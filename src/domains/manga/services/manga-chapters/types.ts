/**
 * Types of the manga chapter list.
 *
 * @module domains/manga/services/manga-chapters/types
 */
import type { MangaLanguageCount } from '../../repositories/manga-chapter'

/** One readable chapter; provider refs and ids stay server-side. */
export interface MangaChapterItem {
  id: number
  number: number
  language: string
  title: string | null
  /** Page count of the preferred provider, when known. */
  pageCount: number | null
  /** Provider ids in preference order. */
  providers: string[]
  /** Collected volume from the metadata catalog, when known. */
  volume?: number | null
  /** First release date (`YYYY-MM-DD`) from the metadata catalog. */
  publishedAt?: string | null
  /** `/media` URL of the volume cover, else the manga cover. */
  thumbnailUrl?: string
}

/** Chapter list of one language plus the hydration flag. */
export interface MangaChaptersState {
  chapters: MangaChapterItem[]
  languages: MangaLanguageCount[]
  /** `true` while slower providers still hydrate chapters. */
  pending: boolean
  /**
   * Set by the page loader when nothing is stored yet and a background
   * refresh was requested (drives the "searching" notice).
   */
  refreshing?: boolean
  /** Language whose chapters are listed; absent when nothing is stored. */
  activeLanguage?: string
  /** Requested language that has no chapters (drives the fallback notice). */
  requestedLanguage?: string
}
