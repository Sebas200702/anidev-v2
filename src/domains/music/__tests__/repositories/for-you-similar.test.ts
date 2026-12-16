/**
 * For-you similarity reads over a stubbed query builder.
 *
 * @module domains/music/__tests__/repositories/for-you-similar
 */
import {
  chainResolving,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const results: unknown[] = []
const select = vi.hoisted(() => vi.fn())
vi.mock('@db/client', () => ({ db: { select } }))

const { filterPublicTracks, findSeedNames, findTracksBySimilarAnime } =
  await import('@music/repositories/for-you/similar')

beforeEach(() => {
  results.length = 0
  select.mockReset().mockImplementation(() => chainResolving(results.shift()))
})

describe('findTracksBySimilarAnime', () => {
  it('returns the ids of the tracks of anime sharing genres', async () => {
    // First select is the genre subquery, never awaited on its own.
    results.push(undefined, [{ id: 10 }, { id: 11 }])
    await expect(findTracksBySimilarAnime(5, 2)).resolves.toEqual([10, 11])
  })

  it('tags failures', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(findTracksBySimilarAnime(5, 2)).rejects.toThrow(
      '[FIND_TRACKS_BY_SIMILAR_ANIME]'
    )
  })
})

describe('filterPublicTracks', () => {
  it('skips the query for no ids', async () => {
    await expect(filterPublicTracks([])).resolves.toEqual([])
    expect(select).not.toHaveBeenCalled()
  })

  it('keeps the allowed ids in the requested order', async () => {
    results.push([{ id: 3 }, { id: 1 }])
    await expect(filterPublicTracks([1, 2, 3])).resolves.toEqual([1, 3])
  })

  it('tags failures', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(filterPublicTracks([1])).rejects.toThrow(
      '[FILTER_PUBLIC_TRACKS]'
    )
  })
})

describe('findSeedNames', () => {
  it('maps artists, genres and anime to id/name lookups', async () => {
    results.push(
      [{ id: 1, name: 'LiSA' }],
      [{ id: 2, name: 'Action' }],
      [{ id: 3, name: 'Frieren' }]
    )
    const names = await findSeedNames({
      artistIds: [1],
      genreIds: [],
      animeIds: [3],
    })
    expect(names.artist.get(1)).toBe('LiSA')
    expect(names.genre.get(2)).toBe('Action')
    expect(names.anime.get(3)).toBe('Frieren')
  })

  it('tags failures', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      findSeedNames({ artistIds: [], genreIds: [], animeIds: [] })
    ).rejects.toThrow('[FIND_SEED_NAMES]')
  })
})
