/**
 * @module domains/user/repositories/import-local/types
 */

/** An episode position ready to store (ids resolved, completion decided). */
export interface EpisodeProgressRow {
  animeId: number
  episodeId: number
  episodeNumber: number
  progressSeconds: number
  durationSeconds: number | null
  completed: boolean
  updatedAt: Date
}

/** A reading position ready to store. */
export interface MangaProgressRow {
  mangaId: number
  source: string
  chapterId: string
  chapterNumber: number | null
  page: number
  pageCount: number
  updatedAt: Date
}

/** An episode as the device knows it: anime and number, no id. */
export interface EpisodeRef {
  animeId: number
  episodeNumber: number
}

/** A catalog episode. */
export interface CatalogEpisode {
  id: number
  animeId: number
  number: number
}
