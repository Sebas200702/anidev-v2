/**
 * "Play something similar": what follows when the queue ran out.
 *
 * @module domains/user/__tests__/services/queue-similar
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const m = vi.hoisted(() => {
  const queue: unknown[] = []
  /** A query builder: every step returns itself, awaiting takes the next answer. */
  const chain = (): unknown =>
    new Proxy(
      {},
      {
        get: (_, key) =>
          key === 'then'
            ? (
                resolve?: (value: unknown) => unknown,
                reject?: (error: unknown) => unknown
              ) => {
                const next = queue.shift()
                return (
                  next instanceof Error
                    ? Promise.reject(next)
                    : Promise.resolve(next)
                ).then(resolve, reject)
              }
            : () => chain(),
      }
    )
  return {
    queue,
    limit: vi.fn(),
    db: { select: () => chain(), selectDistinct: () => chain() },
    tracks: vi.fn(),
    cacheGet: vi.fn(),
    cacheSet: vi.fn(),
  }
})
vi.mock('@db/client', () => ({ db: m.db }))
vi.mock('@lib/cache', () => ({
  cacheGet: m.cacheGet,
  cacheSet: m.cacheSet,
}))
vi.mock('@music/repositories/for-you', () => ({
  findTracksBySimilarAnime: m.tracks,
}))

import { queueSimilarService } from '@user/services/queue-similar'

beforeEach(() => {
  m.queue.length = 0
  m.tracks.mockReset()
  m.cacheGet.mockReset()
  m.cacheGet.mockResolvedValue(null)
  m.cacheSet.mockReset()
})

describe('queueSimilarService.forAnime', () => {
  it('answers the id and title of each anime, nothing else', async () => {
    m.queue.push([
      {
        malId: 9,
        title: 'Naruto',
        score: 8.1,
        episodeId: 70,
        episodeTitle: 'Homecoming',
      },
      {
        malId: 4,
        title: 'Bleach',
        score: 7.9,
        episodeId: null,
        episodeTitle: null,
      },
    ])
    await expect(queueSimilarService.forAnime(21)).resolves.toEqual([
      {
        malId: 9,
        title: 'Naruto',
        artworkUrl: '/media/anime/9/poster/large?source=myanimelist&r=2',
        episodeTitle: 'Homecoming',
        episodeImageUrl: '/media/episode/70/thumbnail?r=2',
      },
      {
        malId: 4,
        title: 'Bleach',
        artworkUrl: '/media/anime/4/poster/large?source=myanimelist&r=2',
      },
    ])
  })

  it('wraps a database failure', async () => {
    m.queue.push(new Error('down'))
    await expect(queueSimilarService.forAnime(21)).rejects.toThrow()
  })
})

describe('queueSimilarService.forManga', () => {
  it('answers the id and title of each manga, nothing else', async () => {
    m.queue.push([{ malId: 11, title: 'Vagabond', score: 9 }])
    await expect(queueSimilarService.forManga(2)).resolves.toEqual([
      {
        malId: 11,
        title: 'Vagabond',
        artworkUrl: '/media/manga/11/cover/large?r=2',
      },
    ])
  })

  it('wraps a database failure', async () => {
    m.queue.push(new Error('down'))
    await expect(queueSimilarService.forManga(2)).rejects.toThrow()
  })
})

describe('queueSimilarService cache', () => {
  it('stores each answer for a few minutes under a versioned key', async () => {
    m.queue.push([{ malId: 11, title: 'Vagabond', score: 9 }])
    await queueSimilarService.forManga(2)
    expect(m.cacheSet).toHaveBeenCalledWith(
      'queue:similar:v3:manga:2',
      {
        value: [
          {
            malId: 11,
            title: 'Vagabond',
            artworkUrl: '/media/manga/11/cover/large?r=2',
          },
        ],
      },
      { ttlSeconds: 300 }
    )
  })

  it('serves a hit without querying the database', async () => {
    m.cacheGet.mockResolvedValue({ value: [{ malId: 9, title: 'Naruto' }] })
    await expect(queueSimilarService.forAnime(21)).resolves.toEqual([
      { malId: 9, title: 'Naruto' },
    ])
    expect(m.queue).toEqual([])
  })
})

describe('queueSimilarService.forMusic', () => {
  it('has nothing when the song belongs to no anime', async () => {
    m.queue.push([])
    await expect(queueSimilarService.forMusic(3)).resolves.toEqual([])
    expect(m.tracks).not.toHaveBeenCalled()
  })

  it('never answers the song that just played', async () => {
    m.queue.push([{ animeId: 5 }])
    m.tracks.mockResolvedValue([3])
    await expect(queueSimilarService.forMusic(3)).resolves.toEqual([])
  })

  it('keeps the order of the genre match and drops songs without a title', async () => {
    m.queue.push([{ animeId: 5 }])
    m.tracks.mockResolvedValue([8, 3, 7, 6])
    m.queue.push([
      { id: 7, title: 'Gurenge' },
      { id: 8, title: 'Silhouette' },
    ])
    await expect(queueSimilarService.forMusic(3)).resolves.toEqual([
      { musicId: 8, title: 'Silhouette' },
      { musicId: 7, title: 'Gurenge' },
    ])
    expect(m.tracks).toHaveBeenCalledWith(5, 11)
  })

  it('wraps a database failure', async () => {
    m.queue.push(new Error('down'))
    await expect(queueSimilarService.forMusic(3)).rejects.toThrow()
  })
})
