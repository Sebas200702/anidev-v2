/**
 * Types of the manga reader session.
 *
 * @module domains/player/services/manga-session/types
 */
import type { ReadingState } from '@player/engines/manga'
import type {
  MangaChapterInfo,
  MangaPage,
  MangaSource,
} from '@player/manga-sources'
import type { PageAnimation } from '@player/utils/manga-animation'
import type { VisualSettings } from '@player/utils/manga-visual'
import type { FitMode } from '@player/utils/manga-zoom'

/** Popover or sheet open over the reader. */
export type MangaMenu =
  | 'language'
  | 'reading'
  | 'fit'
  | 'enhance'
  | 'settings'
  | null

/** Everything the reader UI renders from. */
export interface MangaSessionState {
  status: 'idle' | 'loading' | 'ready' | 'ended' | 'error'
  /** Zero-based page on screen. */
  position: number
  total: number
  /** Pages of the chapter on screen (URLs live here, never in the queue). */
  pages: readonly MangaPage[]
  reading: ReadingState
  language: string
  languages: string[]
  chapterNumber: number | null
  chapters: MangaChapterInfo[]
  previous: MangaChapterInfo | null
  next: MangaChapterInfo | null
  fit: FitMode
  /** Zoom multiplier over the fitted page (1 = fit). */
  zoom: number
  animation: PageAnimation
  visual: VisualSettings
  isChromeVisible: boolean
  /** Fullscreen reading; the bar and menus move into the layer. */
  isImmersive: boolean
  isTrayOpen: boolean
  menu: MangaMenu
  /** A language switch or a retry is looking for pages (loading scrim). */
  isSearching: boolean
  /** Language the reader could not offer for this chapter, if any. */
  languageMiss: string | null
  /** Direction of the last page turn, for the page animation. */
  lastStep: 'next' | 'previous'
}

/** Persisted part of the state. */
export type MangaReaderPrefs = Pick<
  MangaSessionState,
  'fit' | 'animation' | 'visual'
>

/** Collaborators of {@link createMangaSession}. */
export interface MangaSessionDeps {
  source: MangaSource
  storage?: Storage
  /** Starts reading a neighbouring chapter (queue plus route). */
  openChapter: (chapter: MangaChapterInfo) => void
}
