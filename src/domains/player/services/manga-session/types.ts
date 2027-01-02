/**
 * Types of the manga reader session.
 *
 * @module domains/player/services/manga-session/types
 */
import type { ReadingState } from '@player/engines/manga'
import type {
  ChapterRef,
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
  | 'chapters'
  | 'settings'
  | 'zones'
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
  /** Why the last language pick did nothing; `null` when it worked. */
  languageNotice: string | null
  /** Active provider serving the current chapter; `null` when unknown. */
  provider: string | null
  /** Available providers for the current chapter, in preference order. */
  providers: string[]
  /** Why the last server pick did nothing; `null` when it worked. */
  serverNotice: string | null
  chapterNumber: number | null
  chapters: MangaChapterInfo[]
  previous: MangaChapterInfo | null
  next: MangaChapterInfo | null
  fit: FitMode
  /** Zoom multiplier over the fitted page (1 = fit). */
  zoom: number
  /** Narrow portrait screen: double page renders as single (not persisted). */
  isNarrow: boolean
  animation: PageAnimation
  visual: VisualSettings
  isChromeVisible: boolean
  /** Fullscreen reading; the bar and menus move into the layer. */
  isImmersive: boolean
  isTrayOpen: boolean
  menu: MangaMenu
  /** Direction of the last page turn, for the page animation. */
  lastStep: 'next' | 'previous'
}

/** Persisted part of the state. */
export type MangaReaderPrefs = Pick<
  MangaSessionState,
  'fit' | 'animation' | 'visual'
> & {
  /** Layout the reader chose; absent until then (manga type decides). */
  reading?: ReadingState
}

/** Collaborators of {@link createMangaSession}. */
export interface MangaSessionDeps {
  source: MangaSource
  storage?: Storage
  /** Starts reading a neighbouring chapter (queue plus route). */
  openChapter: (chapter: MangaChapterInfo) => void
  /** Tells the page which chapter is on screen, so the URL can follow. */
  syncUrl?: (ref: ChapterRef) => void
}
