/**
 * Unit tests for `queueSimilarRepository`.
 *
 * @module domains/user/__tests__/repositories/queue-similar-repository
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import {
  chainResolving,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'

const db = vi.hoisted(() => ({ select: vi.fn(), selectDistinct: vi.fn() }))
vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@db/client', () => ({ db }))

const { queueSimilarRepository } = await import(
  '@user/repositories/queue-similar'
)

beforeEach(() => vi.clearAllMocks())

describe('queueSimilarRepository', () => {
  it('returns the genre matches of an anime as rows', async () => {
    const rows = [
      {
        malId: 9,
        title: 'Naruto',
        score: 8,
        episodeId: null,
        episodeTitle: null,
      },
    ]
    db.select.mockReturnValue(chainResolving([]))
    db.selectDistinct.mockReturnValue(chainResolving(rows))
    expect(await queueSimilarRepository.findSimilarAnime(21, 10)).toEqual(rows)
  })

  it('returns the genre matches of a manga as rows', async () => {
    const rows = [{ malId: 11, title: 'Vagabond', score: 9 }]
    db.select.mockReturnValue(chainResolving([]))
    db.selectDistinct.mockReturnValue(chainResolving(rows))
    expect(await queueSimilarRepository.findSimilarManga(2, 10)).toEqual(rows)
  })

  it('answers the anime of a song, or nothing', async () => {
    db.select.mockReturnValueOnce(chainResolving([{ animeId: 5 }]))
    expect(await queueSimilarRepository.findAnimeIdOfMusic(3)).toBe(5)
    db.select.mockReturnValueOnce(chainResolving([]))
    expect(await queueSimilarRepository.findAnimeIdOfMusic(3)).toBeUndefined()
  })

  it('loads the titles of some songs', async () => {
    db.select.mockReturnValue(chainResolving([{ id: 7, title: 'Gurenge' }]))
    expect(await queueSimilarRepository.findMusicTitles([7])).toEqual([
      { id: 7, title: 'Gurenge' },
    ])
  })

  it('wraps a database failure', async () => {
    db.select.mockImplementation(throwOnQuery)
    await expect(
      queueSimilarRepository.findMusicTitles([1])
    ).rejects.toBeInstanceOf(InfraError)
  })
})
