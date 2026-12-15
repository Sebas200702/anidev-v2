/**
 * Artwork and genre loading shared by the carousel and the home features.
 *
 * @module domains/anime/services/anime-carousel/artwork
 */
import { ANIME_ARTWORK_MEDIA_TYPES } from '@anime/constants'
import { animeTaxonomyRepository } from '@anime/repositories/anime-taxonomy'
import type { GenreDB } from '@anime/types'
import { getAnimeMediaByIds } from '@media/services/get-anime-media'

/**
 * Loads the media assets and genres of a batch of anime in parallel.
 *
 * @param malIds - Anime ids of a candidate pool
 * @returns Media keyed by anime id and genres grouped per anime
 * @throws {InfraError} When either lookup fails
 */
export const loadAnimeArtwork = async (malIds: number[]) => {
  const [mediaByAnime, genreRows] = await Promise.all([
    getAnimeMediaByIds(malIds, ANIME_ARTWORK_MEDIA_TYPES),
    animeTaxonomyRepository.getGenresByAnimeIds(malIds),
  ])

  const genresByAnime = new Map<number, GenreDB[]>()
  for (const { animeId, ...genre } of genreRows) {
    const list = genresByAnime.get(animeId)
    if (list) list.push(genre)
    else genresByAnime.set(animeId, [genre])
  }
  return { mediaByAnime, genresByAnime }
}
