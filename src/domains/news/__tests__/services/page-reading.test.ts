/** How often the one request about a page is made. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildStoryInput, type StoryInput } from '@news/utils/story-input'
import { material } from '@news/__tests__/utils/story-material'
import { authorNewsArticle, claim, env, page, reset } from './gate-fakes'
import { pageReading } from './page-reading-fake'
import { mustWait, readPages } from '@news/services/composer/reader'

vi.mock('@config/env', () => import('./gate-fakes'))
vi.mock('@news/cache/page-reading/cache', () => import('./page-reading-fake'))
vi.mock('@ai/agents/news-author', () => import('./gate-fakes'))

const HOUR = 3_600_000
const URLS = ['https://animecorner.me/a']
const labelled: StoryInput = buildStoryInput(material())
const mayAsk = vi.fn()
const read = (pages = [page]) =>
  readPages({ urls: URLS, pages, catalog: [], labelled, mayAsk })
const failure = { ok: false, error: { reason: 'failed' } }
const spent = { ok: false, error: { reason: 'exhausted' } }

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T00:00:00Z') })
  reset()
  mayAsk.mockReset().mockResolvedValue(true)
})
afterEach(() => vi.useRealTimers())

describe('the request about a page', () => {
  it('is one, and verifies its claims', async () => {
    const { answer, isWaiting } = await read()
    expect(answer?.found?.isMainRead).toBe(true)
    expect(answer).toMatchObject({ provider: 'groq' })
    expect(isWaiting).toBe(false)
    expect(authorNewsArticle).toHaveBeenCalledTimes(1)
  })

  it('keeps no claim and no sentence', async () => {
    await read()
    expect(await pageReading.get(URLS)).toEqual({
      hash: expect.any(String),
      failures: 0,
      until: 0,
    })
  })

  it('is not made again for facts that had it', async () => {
    mayAsk.mockResolvedValue(false)
    expect(await read()).toMatchObject({ answer: null, isAsked: true })
    expect(authorNewsArticle).not.toHaveBeenCalled()
  })

  it('tells an answer that verified nothing apart from a failure', async () => {
    const wrong = { ...claim, value: '2027-02-20' }
    authorNewsArticle.mockResolvedValue({
      ok: true,
      provider: 'groq',
      model: 'm',
      output: { main: wrong, claims: [wrong], article: {} },
    })
    const { answer, isWaiting } = await read()
    expect(answer?.found).toBeNull()
    expect(isWaiting).toBe(false)
  })

  it('waits 1 h, then 6 h, and gives up after the third failure', async () => {
    env.NEWS_AUTO_PUBLISH = 'false'
    authorNewsArticle.mockResolvedValue(failure)
    const rounds = async (hours: number) => {
      for (let half = 0; half < hours * 2; half++) {
        await read()
        vi.advanceTimersByTime(HOUR / 2)
      }
      return authorNewsArticle.mock.calls.length
    }
    expect(await rounds(1)).toBe(1)
    expect(await mustWait(URLS)).toBe(false)
    expect(await rounds(6)).toBe(2)
    expect(await rounds(48)).toBe(3)
    expect(await read()).toEqual({
      answer: null,
      isWaiting: false,
      isSpent: true,
    })
    // Only the first of them asked for leave.
    expect(mayAsk).toHaveBeenCalledTimes(1)
  })

  it('starts again with another text', async () => {
    authorNewsArticle.mockResolvedValue(failure)
    expect((await read()).isWaiting).toBe(true)
    const more = { ...page, paragraphs: [...page.paragraphs, 'An update.'] }
    await read([more])
    expect(authorNewsArticle).toHaveBeenCalledTimes(2)
  })

  it.each(['exhausted', 'unavailable'])(
    'waits an hour on a quota %s, no failure counted',
    async (reason) => {
      authorNewsArticle.mockResolvedValue({ ok: false, error: { reason } })
      expect((await read()).isWaiting).toBe(true)
      expect(await pageReading.get(URLS)).toMatchObject({
        failures: 0,
        until: Date.now() + HOUR,
      })
      mayAsk.mockResolvedValue(false)
      vi.advanceTimersByTime(HOUR)
      await read()
      expect(authorNewsArticle).toHaveBeenCalledTimes(2)
    }
  )

  it('counts a quota that lasts 3 days as a failure', async () => {
    env.NEWS_AUTO_PUBLISH = 'false'
    authorNewsArticle.mockResolvedValue(spent)
    await read()
    vi.advanceTimersByTime(72 * HOUR - 1)
    await read()
    expect(await pageReading.get(URLS)).toMatchObject({ failures: 0 })
    vi.advanceTimersByTime(HOUR)
    await read()
    expect(await pageReading.get(URLS)).toMatchObject({ failures: 1 })
  })

  it('keeps the wait for quota through another text', async () => {
    authorNewsArticle.mockResolvedValue(spent)
    await read()
    mayAsk.mockResolvedValue(false)
    vi.advanceTimersByTime(HOUR)
    const more = { ...page, paragraphs: [...page.paragraphs, 'An update.'] }
    await read([more])
    expect(authorNewsArticle).toHaveBeenCalledTimes(2)
  })
})
