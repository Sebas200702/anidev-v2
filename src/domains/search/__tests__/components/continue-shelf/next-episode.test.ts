import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

import { resetEpisodeStills } from '@search/components/continue-shelf/episode-still'
import { mergeContinueItems } from '@search/components/continue-shelf/merge'
import { resolveLocalItems } from '@search/components/continue-shelf/resolve'

const json = (body: unknown) =>
  Promise.resolve(
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  )

const EPISODES = [1, 2, 3, 4].map((number) => ({
  id: 100 + number,
  number,
  title: `Episode ${number}`,
  imageUrl: `/media/episode/${100 + number}/thumbnail`,
}))

const fetchWith = (episodes: unknown[]) =>
  vi.fn((url: string) =>
    url === '/api/anime/9'
      ? json({ data: { title: 'Nine', imageUrl: '/poster/9' } })
      : json({ data: episodes })
  )

const entry = (seconds: number, number = 3) => ({
  malId: 9,
  number,
  seconds,
  duration: 1000,
  updatedAt: 1_700_000_000_000,
})

const shelf = async (seconds: number, episodes: unknown[], number = 3) => {
  const items = await resolveLocalItems(
    { anime: [entry(seconds, number)], manga: [] },
    fetchWith(episodes)
  )
  return mergeContinueItems(items, 20)
}

beforeEach(() => resetEpisodeStills())

describe('continue shelf after an episode is finished', () => {
  it.each([1000, 999, 950])(
    'offers the next episode when left at %i of 1000 seconds',
    async (seconds) => {
      const [item] = await shelf(seconds, EPISODES)
      expect(item).toMatchObject({
        kind: 'anime',
        episodeNumber: 4,
        episodeId: 104,
        progressSeconds: 0,
        durationSeconds: null,
        href: '/anime/9/episode/4',
      })
    }
  )

  it('keeps the same episode just below the finished share', async () => {
    const [item] = await shelf(949, EPISODES)
    expect(item).toMatchObject({
      episodeNumber: 3,
      progressSeconds: 949,
      href: '/anime/9/episode/3',
    })
  })

  it('leaves the title out when the finished episode was the last one', async () => {
    expect(await shelf(1000, EPISODES, 4)).toEqual([])
  })

  it('leaves the title out when the episode list cannot be read', async () => {
    expect(await shelf(1000, [])).toEqual([])
  })
})

describe('continue shelf with an unreleased next episode', () => {
  const airing = (airsAt: string) =>
    EPISODES.map((episode) =>
      episode.number === 4
        ? {
            ...episode,
            release: { airsAt, isEstimated: false, isDayKnown: true },
          }
        : episode
    )

  it('leaves the title out, like after the last episode', async () => {
    expect(await shelf(1000, airing('2999-01-01T00:00:00.000Z'))).toEqual([])
  })

  it('offers it once it has aired', async () => {
    const [item] = await shelf(1000, airing('2020-01-01T00:00:00.000Z'))
    expect(item).toMatchObject({ episodeNumber: 4 })
  })
})
