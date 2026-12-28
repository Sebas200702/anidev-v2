/** How often the models are asked about one page. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildStoryInput, type StoryInput } from '@news/utils/story-input'
import { material } from '@news/__tests__/utils/story-material'
import {
  claim,
  director,
  page,
  readMainClaim,
  readNewsSources,
  reset,
} from './gate-fakes'
import { pageReading } from './page-reading-fake'
import { mustWait, readPages } from '@news/services/composer/reader'

vi.mock('@config/env', () => import('./gate-fakes'))
vi.mock('@news/cache/page-reading/cache', () => import('./page-reading-fake'))
vi.mock('@ai/agents/news-reader', () => import('./gate-fakes'))

const HOUR = 3_600_000
const URLS = ['https://animecorner.me/a']
const labelled: StoryInput = buildStoryInput(material())
const read = (pages = [page]) => readPages(URLS, pages, null, labelled)
const wrong = { ...claim, value: '2027-02-20' }

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T00:00:00Z') })
  reset()
})
afterEach(() => vi.useRealTimers())

describe('a page a model read', () => {
  it('is not read again while its text is the same', async () => {
    const first = await read()
    expect(first.found?.isMainRead).toBe(true)
    expect(await read()).toEqual(first)
    expect(readNewsSources).toHaveBeenCalledTimes(1)

    const more = { ...page, paragraphs: [...page.paragraphs, 'An update.'] }
    await read([more])
    expect(readNewsSources).toHaveBeenCalledTimes(2)
  })

  it('leaves no sentence of the page in the memory', async () => {
    await read()
    const kept = JSON.stringify(await pageReading.get(URLS))
    expect(kept).toContain('Keiichiro Saito')
    expect(kept).not.toMatch(/will premiere|Its director is/)
  })

  it('is asked once for a main claim nobody finds', async () => {
    readNewsSources.mockResolvedValue({
      main: wrong,
      claims: [wrong, director],
      provider: 'groq',
    })
    readMainClaim.mockResolvedValue({ claim: null, provider: 'groq' })
    expect((await read()).isWaiting).toBe(false)
    await read()
    expect(readNewsSources).toHaveBeenCalledTimes(1)
    expect(readMainClaim).toHaveBeenCalledTimes(1)
  })
})

describe('a reading that fails', () => {
  it('keeps the first answer and asks later only for what is missing', async () => {
    readNewsSources.mockResolvedValue({
      main: wrong,
      claims: [wrong, director],
      provider: 'groq',
    })
    expect((await read()).isWaiting).toBe(true)
    expect(await mustWait(URLS)).toBe(true)
    await read()
    expect(readMainClaim).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(HOUR)
    readMainClaim.mockResolvedValue({ claim, provider: 'groq' })
    const { found, isWaiting } = await read()
    expect(isWaiting).toBe(false)
    expect(found?.isMainRead).toBe(true)
    expect(readNewsSources).toHaveBeenCalledTimes(1)
    expect(readMainClaim).toHaveBeenCalledTimes(2)
  })

  it('waits 1 h, then 6 h, and gives up after the third time', async () => {
    readNewsSources.mockResolvedValue(null)
    const rounds = async (hours: number) => {
      for (let half = 0; half < hours * 2; half++) {
        await read()
        vi.advanceTimersByTime(HOUR / 2)
      }
      return readNewsSources.mock.calls.length
    }
    expect(await rounds(1)).toBe(1)
    expect(await rounds(6)).toBe(2)
    expect(await rounds(48)).toBe(3)
    expect(await read()).toEqual({ found: null, isWaiting: false })
  })
})
