import './gate-mocks'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory } from '@news/services/composer'
import {
  reading,
  authorNewsArticle,
  env,
  readSourcePages,
  reset,
  state,
} from './gate-fakes'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  reset()
  env.NEWS_AUTO_PUBLISH = 'false'
})
afterEach(() => vi.useRealTimers())

describe('a story no model could read on its pages', () => {
  it.each([
    [
      'no page may be read',
      () => readSourcePages.mockResolvedValue({ pages: [] }),
      'Only Anime News Network says it: Sousou no Frieren premieres on January 15, 2027',
    ],
    [
      'no reader answers',
      () => authorNewsArticle.mockResolvedValue({ ok: false }),
      'No model could read the news on its source page',
    ],
  ])('is held when %s', async (_, arrange, detail) => {
    arrange()
    state.isAlone = true
    // A failed reading is tried three times, hours apart.
    for (const hours of [0, 2, 9]) {
      vi.setSystemTime(Date.now() + hours * 3_600_000)
      if ((await composeStory(7)).status === 'stored') break
    }

    expect(state.decided).toContainEqual(
      expect.objectContaining({ code: 'unconfirmed', detail })
    )
    expect(reading).not.toHaveBeenCalled()
  })
})
