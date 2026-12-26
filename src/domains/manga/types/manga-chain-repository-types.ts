/**
 * Rows of the sequel / prequel chain of a manga.
 *
 * @module domains/manga/types/manga-chain-repository-types
 */

/** A manga of the chain, with the anime that shares its id, if any. */
export interface MangaChainNode {
  malId: number
  title: string
  titleEnglish: string | null
  titleJapanese: string | null
  type: string
  year: number | null
  volumes: number | null
  publishedFrom: string | null
  isAdult: boolean
  animeTitle: string | null
  animeTitleEnglish: string | null
}

/** One stored `Sequel` or `Prequel` row. */
export interface MangaChainLink {
  mangaId: number
  relatedId: number
}
