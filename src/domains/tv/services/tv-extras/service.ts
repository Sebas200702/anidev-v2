/**
 * What surrounds a work on its TV page: seasons, relatives, songs and cast.
 *
 * @module domains/tv/services/tv-extras/service
 * @remarks
 * All of it is secondary: a block that fails is left out and the page still
 * plays or opens the work.
 */
import { loadAnimeExtras } from './anime'
import { loadMangaExtras } from './manga'

export type { TvAnimeExtras } from './anime'

export const tvExtrasService = {
  getAnime: loadAnimeExtras,
  getManga: loadMangaExtras,
}
