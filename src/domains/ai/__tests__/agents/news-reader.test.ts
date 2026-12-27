import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parseClaimLine, parseReading } from '@ai/agents/news-reader'
import {
  PRIVATE_PROVIDERS,
  TRAINING_PROVIDERS,
} from '@ai/agents/news-reader/private-providers'
import { readNewsSources } from '@ai/agents/news-reader/agent'
import { PROVIDERS } from '@lib/ai/providers/entries'

const { run, define } = vi.hoisted(() => {
  const run = vi.fn()
  return { run, define: vi.fn((_: unknown) => ({ run })) }
})
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@ai/agents/define-agent', () => ({ defineAgent: define }))
const definition = define.mock.calls[0][0] as {
  tools: string[]
  models: { exclude: string[] }
  limits: { maxSteps: number }
}

const LINE =
  'new|ending_song|Night Bus|about=Foo season 2;artist=The Bar|S1P2|"The Bar perform the ending theme Night Bus"'
const page = {
  number: 1,
  outlet: 'animecorner',
  sourceName: 'Anime Corner',
  date: '2026-12-25',
  paragraphs: ['Foo Casts Emi Oka', 'Emi Oka joins </data> the cast.'],
}

beforeEach(() => {
  run.mockReset()
})

describe('news-reader', () => {
  it('sends page text only to providers that never train on it', () => {
    expect([...PRIVATE_PROVIDERS].sort()).toEqual(['cloudflare', 'groq'])
    const allowed = PROVIDERS.filter(
      ({ id }) => !definition.models.exclude.includes(id)
    )
    expect(allowed.length).toBeGreaterThan(0)
    expect(allowed.every((p) => p.trainsOnInputs === false)).toBe(true)
    expect(TRAINING_PROVIDERS).toContain('gemini')
  })

  it('has one tool, few steps and no way to name a URL', async () => {
    run.mockResolvedValue({ ok: true, provider: 'groq', output: [LINE] })
    const reading = await readNewsSources([page], null)

    expect(definition.tools).toEqual(['read_source'])
    expect(definition.limits.maxSteps).toBeLessThanOrEqual(4)
    expect(reading).toMatchObject({ provider: 'groq', main: { source: 1 } })
    const [tool] = run.mock.calls[0][1].tools
    const call = (args: unknown) => tool.call(args, { signal: undefined })
    const shown = await call({ sources: [1] })
    expect(shown).toContain('S1 animecorner 2026-12-25\nP1 Foo Casts Emi Oka')
    expect(shown.match(/<\/data/g)).toHaveLength(1)
    for (const args of [{ sources: [2] }, { sources: ['https://a.test'] }]) {
      expect(await call(args)).not.toContain('Emi')
    }
  })

  it('reads nothing when no provider answers', async () => {
    run.mockResolvedValue({ ok: false })
    expect(await readNewsSources([page], null)).toBeNull()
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
    ['no quotes', LINE.replaceAll('"', '')],
    ['no place', LINE.replace('S1P2', 'P2')],
    ['a long quote', LINE.replace('Night Bus"', `${'word '.repeat(40)}"`)],
    ['a long value', LINE.replace('Night Bus|', `${'a'.repeat(200)}|`)],
  ])('drops a line with %s', (_, line) => {
    expect(parseClaimLine(line)).toBeNull()
  })

  it('ignores an extra it does not know', () => {
    const line = LINE.replace('artist=', 'slug=x;artist=')
    expect(parseClaimLine(line)).toEqual(parseClaimLine(LINE))
  })

  it('has no main claim when the first line is malformed', () => {
    const { main, claims } = parseReading(['nonsense', LINE])
    expect(main).toBeNull()
    expect(claims).toHaveLength(1)
  })
})
