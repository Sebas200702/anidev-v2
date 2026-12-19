/**
 * @module domains/user/repositories/queue-similar/types
 */

/** An anime that shares a genre, with the title of its first episode. */
export interface SimilarAnimeRow {
  malId: number
  title: string
  score: number | null
  episodeId: number | null
  episodeTitle: string | null
}

/** A manga that shares a genre. */
export interface SimilarMangaRow {
  malId: number
  title: string
  score: number | null
}

/** The title of a song (`null` when it has none). */
export interface SimilarMusicRow {
  id: number
  title: string | null
}
