/**
 * Types of the home "continue where you left off" section.
 *
 * @module domains/search/components/continue-shelf/types
 */
import type { ContinueFetch } from './account'

/** What the `site.home.continue` setting offers. */
export type ContinueMode = 'together' | 'separately' | 'anime' | 'manga' | 'off'

/** Anime entry of `GET /api/user/continue`; local ones are built to match. */
export interface ContinueAnimeItem {
  kind: 'anime'
  animeId: number
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  posterUrl: string | null
  /** `0` for an entry that only exists on this device. */
  episodeId: number
  episodeNumber: number
  episodeTitle: string | null
  thumbnailUrl: string | null
  progressSeconds: number
  durationSeconds: number | null
  href: string
  /** ISO timestamp. */
  updatedAt: string
}

/** Manga entry of `GET /api/user/continue`. */
export interface ContinueMangaItem {
  kind: 'manga'
  mangaId: number
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  coverUrl: string | null
  source: string
  chapterId: string
  chapterNumber: number | null
  /** 0-based. */
  page: number
  pageCount: number
  pageImageUrl: string | null
  href: string
  updatedAt: string
}

/** A removal the account remembers. */
export interface ContinueDismissal {
  kind: 'anime' | 'manga'
  id: number
  /** ISO timestamp. */
  at: string
}

/** One title to continue. */
export type ContinueItem = ContinueAnimeItem | ContinueMangaItem

/** What the card shows, ready to print. */
export interface ContinueCardView {
  kind: 'anime' | 'manga'
  /** MAL id of the anime or manga. */
  id: number
  href: string
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  imageUrl: string
  /** Shown when `imageUrl` fails to load: the poster or the cover. */
  fallbackUrl: string
  label: string
  detail: string
  /** Length of an episode; empty for a chapter or when unknown. */
  duration: string
  percent: number
}

/** Anime position kept on this device (`anidev:player:progress`). */
export interface LocalAnimeEntry {
  malId: number
  number: number
  seconds: number
  duration: number
  /** Epoch milliseconds. */
  updatedAt: number
}

/** Reading position kept on this device (`anidev:manga:progress-meta:*`). */
export interface LocalMangaEntry {
  mangaId: number
  source: string
  chapterId: string
  chapterNumber: number | null
  page: number
  pageCount: number
  /** Cover of the chapter's volume; absent in older entries. */
  coverUrl?: string
  updatedAt: number
}

/** One rail of the section and the catalogs it lists. */
export interface ContinueRail {
  id: 'all' | 'anime' | 'manga'
  kinds: readonly ('anime' | 'manga')[]
}

/** The title of a card, as it is on screen. */
export interface RemovalTarget {
  kind: 'anime' | 'manga'
  id: number
  title: string
  image?: string
  /** Progress date of the entry. */
  updatedAt: string
}

export interface RemovalContext {
  /** Whether the account is told too. */
  sync: boolean
  fetchImpl: ContinueFetch
  /** Draws the section now on the page again. */
  rehydrate: () => Promise<unknown>
}
