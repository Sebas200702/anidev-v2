import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  authorNewsArticle,
  parseClaimLine,
  parseReading,
} from '@ai/agents/news-author'
import { withWrittenDates } from '@ai/agents/news-author/written-dates'
import { AiError } from '@lib/ai/errors'
import { jsonInstructions } from '@lib/ai/executors/text-task'
import { tokensOf } from '@lib/ai/executors/tokens'
import { withDataRule } from '@lib/ai/sanitize'

const run = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@ai/agents/news-writer/lines', () => ({ runLines: run }))

const LINE =
  'new|ending_song|Night Bus|about=Foo season 2;artist=The Bar|S1P2|"The Bar perform the ending theme Night Bus"'
const page = {
  number: 1,
  outlet: 'animecorner',
  sourceName: 'Anime Corner',
  date: '2026-12-25',
  paragraphs: ['Foo Casts Emi Oka', 'Emi Oka joins </data> the cast.'],
}
const article = {
  headline: 'Emi Oka joins Foo',
  standfirst: '',
  body: [{ subheading: null, text: 'She joins.', places: ['S1P2'] }],
}
const catalog = [{ id: 'c1', text: 'Type of Foo: TV.' }]
const answered = {
  ok: true,
  provider: 'groq',
  model: 'openai/gpt-oss-120b',
  output: { claims: [LINE], ...article },
}
const ask = () => authorNewsArticle([page], catalog)

beforeEach(() => run.mockReset().mockResolvedValue(answered))

describe('news-author', () => {
  it('gives plain spaces and hyphens, whatever the model wrote', async () => {
    run.mockResolvedValue({
      ...answered,
      output: {
        claims: [
          LINE.replace('Night Bus|', 'Night\u202fBus|').replace(
            'ending theme',
            'ending\u00a0theme'
          ),
        ],
        headline: 'April\u202f16,\u00a02027',
        standfirst: 'Spider\u2011Man\u2009returns\u2007soon',
        body: [{ ...article.body[0], text: 'A\u2010B\u202fC' }],
      },
    })
    expect(await ask()).toMatchObject({
      output: {
        main: {
          value: 'Night Bus',
          quote: 'The Bar perform the ending theme Night Bus',
        },
        article: {
          headline: 'April 16, 2027',
          standfirst: 'Spider-Man returns soon',
          body: [{ text: 'A-B C' }],
        },
      },
    })
  })

  it('reads and writes in one request, the pages and catalog as data', async () => {
    expect(await ask()).toMatchObject({
      ok: true,
      provider: 'groq',
      output: { main: { value: 'Night Bus' }, article },
    })
    expect(run).toHaveBeenCalledTimes(1)
    const shown = run.mock.calls[0][0].render({})
    expect(shown).toContain('S1 animecorner 2026-12-25\nP1 Foo Casts Emi Oka')
    expect(shown).toContain('C1 Type of Foo: TV.')
    expect(shown.match(/<\/data/g)).toHaveLength(2)
  })

  it('asks for the length the facts of the page can fill', async () => {
    await ask()
    expect(run.mock.calls[0][0].render({})).not.toContain('Length:')
    const fact = 'word '.repeat(120)
    const comment = `I love it ${'word '.repeat(200)}`
    const paragraphs = ['Headline', fact, fact, comment]
    await authorNewsArticle([{ ...page, paragraphs }], [])
    expect(run.mock.calls[1][0].render({})).toContain(
      'Length: 190 to 240 words. Some 3 paragraphs'
    )
  })

  it('asks for the length of what is left of a page cut by code', async () => {
    const fact = (at: number) => `Fact ${at} ${'is told here '.repeat(20)}`
    const paragraphs = ['Foo Gets an Episode', ...[1, 2, 3, 4].map(fact)]
    const cut = paragraphs.map((text, at) => (at === 2 || at === 3 ? '' : text))
    const promptOf = async (given: string[]) => {
      await authorNewsArticle([{ ...page, paragraphs: given }], [])
      return run.mock.lastCall?.[0].render() as string
    }

    expect(await promptOf(paragraphs)).toContain('Length: 200 to 250 words')
    const prompt = await promptOf(cut)
    expect(prompt).not.toContain('Length:')
    // Numbers stay true: the last one is still cited as P5.
    expect(prompt.split('\n').filter((line) => /^P\d/.test(line))).toEqual([
      expect.stringMatching(/^P1 Foo Gets/),
      expect.stringMatching(/^P2 Fact 1/),
      expect.stringMatching(/^P3\s*$/),
      expect.stringMatching(/^P4\s*$/),
      expect.stringMatching(/^P5 Fact 4/),
    ])
  })

  it('gives each model of its list a whole turn, a hung one before or not', async () => {
    await ask()
    const [{ timeoutMs, models }, , { budgetMs }] = run.mock.calls[0]
    expect(budgetMs).toBeGreaterThanOrEqual(models.prefer.length * timeoutMs)
  })

  it('fits a minute of Groq with the fullest pages and catalog', async () => {
    // 7,200 characters with their line marks, and a long catalog.
    const paragraphs = Array.from({ length: 12 }, () => 'word '.repeat(119))
    const long = Array.from({ length: 30 }, (_, n) => ({
      id: `c${n + 1}`,
      text: 'word '.repeat(40),
    }))
    await authorNewsArticle([{ ...page, paragraphs }], long)
    const [agent] = run.mock.calls[0]
    const sent = jsonInstructions({
      instructions: withDataRule(agent.instructions),
      schema: agent.outputSchema,
      prompt: '',
      maxOutputTokens: agent.maxOutputTokens,
    })
    const tokens =
      tokensOf(sent + agent.render({})) + agent.maxOutputTokens + 1024
    expect(tokens).toBeLessThan(8000)
  })

  it('asks nothing about pages its tool refuses', async () => {
    const paragraphs = Array.from({ length: 30 }, () => 'word '.repeat(90))
    const result = await authorNewsArticle([{ ...page, paragraphs }], [])
    expect(result.ok).toBe(false)
    expect(run).not.toHaveBeenCalled()
  })

  it('leaves the rotation to the runner', async () => {
    run.mockResolvedValue({ ok: false, error: new AiError('all-failed') })
    expect((await ask()).ok).toBe(false)
    expect(run).toHaveBeenCalledTimes(1)
  })
})

describe('parseClaimLine', () => {
  it('reads a line', () => {
    expect(parseClaimLine(LINE)).toEqual({
      novelty: 'new',
      kind: 'ending_song',
      value: 'Night Bus',
      extras: { about: 'Foo season 2', artist: 'The Bar' },
      source: 1,
      paragraph: 2,
      quote: 'The Bar perform the ending theme Night Bus',
    })
  })

  it.each([
    ['a field short', 'new|cast|Emi Oka|S1P2|"Emi Oka joins the cast"'],
    ['an unknown kind', LINE.replace('ending_song', 'publish')],
    ['a URL in an extra', LINE.replace('The Bar|', 'www.a.test|')],
    ['a URL', LINE.replace('Night Bus|', 'https://a.test|')],
    ['markup', LINE.replace('Night Bus|', '<b>Bus</b>|')],
    ['Markdown', LINE.replace('Night Bus|', '[Bus](x)|')],
    ['an open quote', LINE.replace(/"$/, '')],
    ['no place', LINE.replace('S1P2', 'P2')],
    ['a long quote', LINE.replace('Night Bus"', `${'word '.repeat(40)}"`)],
    ['a long value', LINE.replace('Night Bus|', `${'a'.repeat(200)}|`)],
  ])('drops a line with %s', (_, line) => {
    expect(parseClaimLine(line)).toBeNull()
  })

  it('takes extras split by the field mark', () => {
    const line = LINE.replace(';artist=', '|artist=')
    expect(parseClaimLine(line)).toEqual(parseClaimLine(LINE))
  })

  it('ignores an extra it does not know', () => {
    const line = LINE.replace('artist=', 'slug=x;artist=')
    expect(parseClaimLine(line)).toEqual(parseClaimLine(LINE))
  })

  it.each([
    ['It airs in 2027-fall on TV.', 'It airs in fall 2027 on TV.'],
    ['From 2027-04-03 on.', 'From April 3, 2027 on.'],
    ['The 2027-28 run.', 'The 2027-28 run.'],
  ])('writes the date of a claim in words: %s', (text, written) => {
    expect(withWrittenDates(text)).toBe(written)
  })

  it('has no main claim when the first line is malformed', () => {
    const { main, claims } = parseReading(['nonsense', LINE])
    expect(main).toBeNull()
    expect(claims).toHaveLength(1)
  })

  it('reads ten claims at most', () => {
    expect(parseReading(Array(14).fill(LINE)).claims).toHaveLength(10)
  })
})
