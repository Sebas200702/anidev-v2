/**
 * What a detail-page hero continues from.
 *
 * @module domains/search/components/hero-continue/types
 */
import type { ContinueMangaItem } from '@search/components/continue-shelf/types'

export interface AnimeResume {
  number: number
  /** Watched share, 0 to 1. */
  share: number
}

export interface MangaResume {
  chapterId: string
  chapterNumber: number
  /** Read share of the chapter's pages, 0 to 1. */
  share: number
  /** Set when the account's entry beats this device's. */
  account: ContinueMangaItem | undefined
}
