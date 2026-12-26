/**
 * Next and queue of the watch page leave out unaired episodes (S1).
 *
 * @module domains/anime/__tests__/mappers/aired-window
 */
import { describe, expect, it } from 'vitest'
import { animeEpisodesFixture } from '@anime/fixtures/anime-episodes'
import { mapAiredWindow } from '@anime/mappers/aired-window'

const locked = {
  airsAt: '2027-01-03T07:30:00.000Z',
  isEstimated: false,
  isDayKnown: true,
  isTimeKnown: true,
}
const [first, second, third] = animeEpisodesFixture.list
const window = {
  list: [first, second, { ...third, release: locked }],
  total: 3,
}
const map = (episode: typeof first) =>
  mapAiredWindow({
    episode,
    window,
    now: Date.parse('2026-12-26'),
    hrefFor: (number) => `/e/${number}`,
  })

describe('mapAiredWindow', () => {
  it('offers the aired next episode and queues only aired ones', () => {
    const result = map(first)
    expect(result.nextEpisodeHref).toBe('/e/2')
    expect(
      JSON.parse(result.upcoming).map(({ n }: { n: number }) => n)
    ).toEqual([2])
  })

  it('has no next before an unaired one', () => {
    const result = map(second)
    expect(result.nextEpisodeHref).toBeUndefined()
    expect(result.nextEpisode).toBeUndefined()
    expect(result.upcoming).toBe('[]')
  })

  it('locks the unaired episode itself', () => {
    expect(map({ ...third, release: locked }).isLocked).toBe(true)
  })
})
