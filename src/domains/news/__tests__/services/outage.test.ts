/** Our own outage spends no try: a story waits for as long as it is news. */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mustWait, readPages } from '@news/services/composer/reader'
import { noteFailed, noteShort } from '@news/services/composer/tries'
import { refusal, settleOutcome } from '@news/services/composer/unattended'
import { buildStoryInput } from '@news/utils/story-input'
import { material } from '@news/__tests__/utils/story-material'
import { authored, authorNewsArticle, claim, page, reset } from './gate-fakes'
import { pageReading } from './page-reading-fake'

vi.mock('@config/env', () => import('./gate-fakes'))
vi.mock('@news/repositories/news-draft', () => ({ newsDraftRepository: {} }))
vi.mock('@news/cache/page-reading/cache', () => import('./page-reading-fake'))
vi.mock('@ai/agents/news-author', () => import('./gate-fakes'))
vi.mock('@news/services/composer/pace', () => ({ notePageRequest: () => {} }))

const HOUR = 3_600_000
const START = Date.UTC(2026, 11, 20)
const urls = ['https://example.test/a']
const labelled = buildStoryInput(material())
const story = {
  id: 1,
  type: 'announcement',
  newsAtMs: START,
  signals: [{ url: urls[0], title: 'Frieren staff update' }],
  links: [],
} as never
const failure = (reason: string) => ({ ok: false, error: { reason } })

/** One round of the worker at an hour. @returns What became of the story */
const round = async (hour: number) => {
  vi.setSystemTime(START + hour * HOUR + hour * 1000)
  if (refusal(story, labelled)) return 'discard'
  if (await mustWait(urls)) return 'wait'
  const read = await readPages({
    urls,
    pages: [page],
    catalog: [],
    labelled,
    mayAsk: async () => hour === 0,
  })
  if (read.answer) return 'answered'
  if (read.isWaiting) return 'wait'
  const code = read.isSpent ? 'no-facts' : 'no-reading'
  return settleOutcome(story, { sources: null } as never, [{ code }])
}

beforeEach(() => {
  reset()
  vi.useFakeTimers({ now: START })
  return () => vi.useRealTimers()
})

describe('an author that does not answer', () => {
  it.each(['failed', 'exhausted', 'unavailable'])(
    'is asked again once it is back: %s',
    async (reason) => {
      authorNewsArticle.mockResolvedValue(failure(reason))
      for (let hour = 0; hour < 60; hour++) {
        expect(await round(hour)).toBe('wait')
      }
      authorNewsArticle.mockResolvedValue(authored([claim]))
      const next = []
      for (let hour = 60; hour < 67; hour++) next.push(await round(hour))
      expect(next).toContain('answered')
    }
  )

  it('ends the story only when it is a week old', async () => {
    authorNewsArticle.mockResolvedValue(failure('failed'))
    const outcomes: string[] = []
    for (let hour = 0; hour <= 168; hour++) outcomes.push(await round(hour))
    expect(outcomes.indexOf('discard')).toBe(168)
    // At 0 h and 1 h, then every 6 h or so.
    expect(authorNewsArticle.mock.calls.length).toBeLessThan(32)
  })
})

describe('what does spend a try', () => {
  it('is a second draft that failed, not a silent reader', async () => {
    for (let count = 0; count < 10; count++) {
      expect(await noteFailed(urls, [page], {})).toBe(true)
    }
    expect(await noteFailed(urls, [page], { model: 'groq/a' })).toBe(true)
    expect(await noteFailed(urls, [page], { model: 'groq/b' })).toBe(false)
  })

  it('is a third draft too short, whatever failed before', async () => {
    authorNewsArticle.mockResolvedValue(failure('failed'))
    await round(0)
    await round(2)
    expect(await noteShort(urls, [page])).toBe(true)
    expect(await noteShort(urls, [page])).toBe(true)
    expect(await noteShort(urls, [page])).toBe(false)
    expect(await pageReading.get(urls)).toMatchObject({ failures: 0, short: 3 })
    expect(await round(3)).toBe('discard')
  })
})
