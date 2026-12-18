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
  }
})
vi.mock('@db/client', () => ({ db: m.db }))
vi.mock('@music/repositories/for-you', () => ({
  findTracksBySimilarAnime: m.tracks,
}))

import { queueSimilarService } from '@user/services/queue-similar'

beforeEach(() => {
  m.queue.length = 0
  m.tracks.mockReset()
})

describe('queueSimilarService.forAnime', () => {
  it('answers the id and title of each anime, nothing else', async () => {
    m.queue.push([
      { malId: 9, title: 'Naruto', score: 8.1 },
      { malId: 4, title: 'Bleach', score: 7.9 },
    ])
    await expect(queueSimilarService.forAnime(21)).resolves.toEqual([
      { malId: 9, title: 'Naruto' },
      { malId: 4, title: 'Bleach' },
    ])
  })

  it('wraps a database failure', async () => {
    m.queue.push(new Error('down'))
    await expect(queueSimilarService.forAnime(21)).rejects.toThrow()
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
