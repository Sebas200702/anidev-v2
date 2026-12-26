/**
 * Unit tests for the paginated upcoming-episodes rule.
 *
 * @module domains/player/__tests__/utils/episode-top-up
 */
import type { EpisodeItem } from '@player/types'
import {
  fetchEpisodesAfter,
  getLastQueuedEpisode,
  pickUpcomingEpisodesToEnqueue,
} from '@player/utils/next-episode'
import { describe, expect, it, vi } from 'vitest'

const current: EpisodeItem = {
  uid: 'episode:21:5',
  kind: 'episode',
  resourceId: 'episode:21:5',
  title: 'Episode 5',
  transition: { crossfadeSeconds: 0, autoAdvance: false },
  context: { kind: 'anime', id: '21' },
  payload: { malId: 21, episodeId: '', number: 5 },
}
const many = Array.from({ length: 1200 }, (_, index) => ({
  number: index + 1,
}))
const pick = (over: Record<string, unknown> = {}) =>
  pickUpcomingEpisodesToEnqueue({
    isEnabled: true,
    current,
    upcoming: many,
    order: [current.uid],
    ...over,
  })

describe('paginated upcoming episodes', () => {
  it('queues exactly one page of 100 out of 1200 episodes', () => {
    const items = pick()
    expect(items).toHaveLength(100)
    expect(items[0]?.payload.number).toBe(6)
    expect(items[99]?.payload.number).toBe(105)
  })

  it('adds the next page after the first one without duplicates', () => {
    const first = pick()
    const order = [current.uid, ...first.map((item) => item.uid)]
    const second = pick({ order })
    expect(second[0]?.payload.number).toBe(106)
    expect(second).toHaveLength(100)
    const all = new Set([...order, ...second.map((item) => item.uid)])
    expect(all.size).toBe(201)
  })

  it('returns what is left on the last page and nothing past the end', () => {
    const upcoming = [{ number: 6 }, { number: 7 }]
    expect(pick({ upcoming })).toHaveLength(2)
    expect(pick({ upcoming: [] })).toEqual([])
  })

  it('skips gaps in the numbering and keeps order', () => {
    const upcoming = [{ number: 9 }, { number: 6 }, { number: 8 }]
    expect(pick({ upcoming }).map((item) => item.payload.number)).toEqual([
      6, 8, 9,
    ])
  })
})

describe('getLastQueuedEpisode', () => {
  it('is the highest episode number of the anime in the queue', () => {
    const items = {
      a: { kind: 'episode', payload: { malId: 21, number: 9 } },
      b: { kind: 'episode', payload: { malId: 21, number: 30 } },
      c: { kind: 'episode', payload: { malId: 7, number: 99 } },
    } as never
    expect(getLastQueuedEpisode(items, ['a', 'b', 'c'], 21)).toBe(30)
    expect(getLastQueuedEpisode(items, [], 21)).toBe(0)
  })
})

describe('fetchEpisodesAfter', () => {
  const page = (numbers: number[], total: number) => ({
    ok: true,
    json: async () => ({
      data: numbers.map((number) => ({ number, title: `T${number}` })),
      meta: { total },
    }),
  })

  it('asks the page of the episode and the one before it, keeps newer ones', async () => {
    const fetcher = vi.fn(async (url: string) =>
      url.includes('page=1&') ? page([99, 100], 150) : page([101, 102], 150)
    )
    const result = await fetchEpisodesAfter(21, 100, fetcher as never)
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(result.episodes.map((entry) => entry.number)).toEqual([101, 102])
    expect(result.total).toBe(150)
    expect(result.episodes[0]?.title).toBe('T101')
  })

  it('is empty and unknown when the request fails', async () => {
    const fetcher = vi.fn(async () => ({ ok: false, json: async () => ({}) }))
    expect(await fetchEpisodesAfter(21, 4, fetcher as never)).toEqual({
      episodes: [],
      total: undefined,
    })
  })
})

describe('fetchEpisodesAfter with unreleased episodes', () => {
  it('neither offers nor counts them', async () => {
    const release = (airsAt: string) => ({
      airsAt,
      isEstimated: false,
      isDayKnown: true,
    })
    const data = [
      { number: 2, release: release('2020-01-01T00:00:00Z') },
      { number: 3, release: release('2999-01-01T00:00:00Z') },
    ]
    const { episodes, total } = await fetchEpisodesAfter(1, 1, async () => ({
      ok: true,
      json: async () => ({ data, meta: { total: 3 } }),
    }))
    expect(episodes.map(({ number }) => number)).toEqual([2])
    expect(total).toBe(2)
  })
})
