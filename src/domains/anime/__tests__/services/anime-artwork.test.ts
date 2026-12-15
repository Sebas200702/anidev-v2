/**
 * Tests for {@link loadAnimeArtwork}.
 *
 * @module domains/anime/__tests__/services/anime-artwork
 * @remarks Both lookups are mocked; covers the per-anime genre grouping.
 */
import { describe, expect, it, vi } from 'vitest'

const { getAnimeMediaByIds, getGenresByAnimeIds } = vi.hoisted(() => ({
  getAnimeMediaByIds: vi.fn(),
  getGenresByAnimeIds: vi.fn(),
}))
vi.mock('@media/services/get-anime-media', () => ({ getAnimeMediaByIds }))
vi.mock('@anime/repositories/anime-taxonomy', () => ({
  animeTaxonomyRepository: { getGenresByAnimeIds },
}))

const { loadAnimeArtwork } = await import(
  '@anime/services/anime-carousel/artwork'
)

describe('loadAnimeArtwork', () => {
  it('returns the media lookup and groups genres per anime', async () => {
    const media = new Map([[1, []]])
    getAnimeMediaByIds.mockResolvedValue(media)
    getGenresByAnimeIds.mockResolvedValue([
      { animeId: 1, malId: 1, name: 'Action' },
      { animeId: 2, malId: 22, name: 'Romance' },
      { animeId: 1, malId: 8, name: 'Drama' },
    ])

    const result = await loadAnimeArtwork([1, 2, 3])

    expect(getAnimeMediaByIds).toHaveBeenCalledWith(
      [1, 2, 3],
      ['background', 'banner', 'clearlogo', 'clearart']
    )
    expect(getGenresByAnimeIds).toHaveBeenCalledWith([1, 2, 3])
    expect(result.mediaByAnime).toBe(media)
    expect(result.genresByAnime.get(1)).toEqual([
      { malId: 1, name: 'Action' },
      { malId: 8, name: 'Drama' },
    ])
    expect(result.genresByAnime.get(2)).toEqual([
      { malId: 22, name: 'Romance' },
    ])
    expect(result.genresByAnime.has(3)).toBe(false)
  })

  it('fails when either lookup fails', async () => {
    getAnimeMediaByIds.mockResolvedValue(new Map())
    getGenresByAnimeIds.mockRejectedValue(new Error('db down'))

    await expect(loadAnimeArtwork([1])).rejects.toThrow('db down')
  })
})
