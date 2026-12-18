/**
 * Types of the paged manga engine.
 *
 * @module domains/player/engines/manga/types
 */

import type { MangaSource } from '@player/manga-sources'
import type { MangaProgressStore } from './progress'

/** Collaborators of {@link MangaEngine}. */
export interface MangaEngineDeps {
  source: MangaSource
  progress?: MangaProgressStore
  /** Manga type (`manga`, `manhwa`, ...) used for the reading defaults. */
  mangaType?: string
  /** Language the reader chose for a manga, if any. */
  preferredLanguage?: (mangaId: string) => string | undefined
  /** Layout the reader chose for a manga, if any. */
  readingFor?: (mangaId: string) => ReadingState | undefined
  /** Starts loading a page image; returns what releases it. */
  preloadImage?: (url: string) => () => void
}

/** How pages are laid out. */
export type ReadingMode = 'single' | 'double' | 'vertical' | 'horizontal'

/** Reading direction; `vertical` is the webtoon strip. */
export type ReadingDirection = 'rtl' | 'ltr' | 'vertical'

/** Layout state the reader UI renders from. */
export interface ReadingState {
  mode: ReadingMode
  direction: ReadingDirection
}
