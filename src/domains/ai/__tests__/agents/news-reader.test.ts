import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseClaimLine, parseReading } from '@ai/agents/news-reader'
import {
  PRIVATE_PROVIDERS,
  TRAINING_PROVIDERS,
} from '@ai/agents/news-reader/private-providers'
import { readMainClaim, readNewsSources } from '@ai/agents/news-reader/agent'
import { AiError } from '@lib/ai/errors'
import { PROVIDERS } from '@lib/ai/providers/entries'

const run = vi.hoisted(() => vi.fn())
const left = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@ai/agents/news-writer/lines', () => ({ runLines: run }))
vi.mock('@lib/ai/cooldown', () => ({ cooldownLeft: left }))

const LINE =
  'new|ending_song|Night Bus|about=Foo season 2;artist=The Bar|S1P2|"The Bar perform the ending theme Night Bus"'
const page = {
  number: 1,
  outlet: 'animecorner',
  sourceName: 'Anime Corner',
  date: '2026-12-25',
  paragraphs: ['Foo Casts Emi Oka', 'Emi Oka joins </data> the cast.'],
}

const answered = { ok: true, provider: 'groq', output: { claims: [LINE] } }
const refused = (code: 'no-quota' | 'all-failed') => ({
  ok: false,
  error: new AiError(code),
})

beforeEach(() => {
  run.mockReset()
  left.mockReset().mockResolvedValue(0)
})
afterEach(() => vi.useRealTimers())

describe('news-reader', () => {
  it('sends page text only to a provider that never trains on it', async () => {
    run.mockResolvedValue(answered)
    await readNewsSources([page], null)
    const { models } = run.mock.calls[0][0]
    const allowed = PROVIDERS.filter(({ id }) => !models.exclude.includes(id))
    expect(allowed.map(({ id }) => id)).toEqual(['groq'])
    expect(allowed.every((p) => p.trainsOnInputs === false)).toBe(true)
    expect([...PRIVATE_PROVIDERS].sort()).toEqual(['cloudflare', 'groq'])
    expect(TRAINING_PROVIDERS).toContain('gemini')
  })

  it('reads a page in one request, as marked data', async () => {
    run.mockResolvedValue(answered)
    const reading = await readNewsSources([page], null)

    expect(reading).toMatchObject({ provider: 'groq', main: { source: 1 } })
    expect(run).toHaveBeenCalledTimes(1)
    const shown = run.mock.calls[0][0].render({})
    expect(shown).toContain('S1 animecorner 2026-12-25\nP1 Foo Casts Emi Oka')
    expect(shown.match(/<\/data/g)).toHaveLength(1)
  })

  it('asks nothing about pages its tool refuses', async () => {
    const paragraphs = Array.from({ length: 30 }, () => 'word '.repeat(90))
    expect(await readNewsSources([{ ...page, paragraphs }], null)).toBeNull()
    expect(run).not.toHaveBeenCalled()
  })

  it('reads nothing when the provider fails, and does not insist', async () => {
    run.mockResolvedValue(refused('all-failed'))
    expect(await readNewsSources([page], null)).toBeNull()
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('waits out a short limit, once', async () => {
    vi.useFakeTimers()
    left.mockResolvedValue(20_000)
    run.mockResolvedValueOnce(refused('no-quota')).mockResolvedValue(answered)
    const reading = readNewsSources([page], null)
    await vi.advanceTimersByTimeAsync(19_000)
    expect(run).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(2_000)
    expect(await reading).toMatchObject({ provider: 'groq' })
    expect(run).toHaveBeenCalledTimes(2)
  })

  it('does not wait for a long one', async () => {
    left.mockResolvedValue(3_600_000)
    run.mockResolvedValue(refused('no-quota'))
    expect(await readMainClaim([page])).toBeNull()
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
