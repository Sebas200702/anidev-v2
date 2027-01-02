/**
 * Public shapes of the manga reader session: its controls and handle.
 *
 * @module domains/player/services/manga-session/session-types
 */
import type { MangaReaderEngine, ReadingState } from '@player/engines/manga'
import type { MangaChapterInfo } from '@player/manga-sources'
import type { PageAnimation } from '@player/utils/manga-animation'
import type { VisualSettings } from '@player/utils/manga-visual'
import type { FitMode } from '@player/utils/manga-zoom'
import type { SessionStore } from './store'
import type { MangaMenu, MangaSessionState } from './types'

/** Imperative actions of the reader UI. */
export interface MangaSessionControls {
  next(): void
  previous(): void
  seek(page: number): void
  /** Reports a loaded page's real size (wide-page detection). */
  reportPageSize(index: number, width: number, height: number): void
  setReading(change: Partial<MangaSessionState['reading']>): void
  switchLanguage(language: string): Promise<void>
  switchProvider(provider: string): Promise<void>
  openNext(): void
  openPrevious(): void
  /** Reads a chapter of the list (same host path as next/previous). */
  openChapter(chapter: MangaChapterInfo): void
  setFit(fit: FitMode): void
  setZoom(zoom: number): void
  setAnimation(animation: PageAnimation): void
  setVisual(change: Partial<VisualSettings>): void
  setMenu(menu: MangaMenu): void
  toggleChrome(): void
  setImmersive(isImmersive: boolean): void
  toggleTray(): void
  /** Reports a narrow portrait screen (collapses double page). */
  setNarrow(isNarrow: boolean): void
}

/** A running session. */
export interface MangaSession {
  store: SessionStore
  controls: MangaSessionControls
  /** Follows `engine`; returns the unbind function. */
  bind(engine: MangaReaderEngine): () => void
  /** Language the reader chose for a manga (engine factory hook). */
  getPreferredLanguage(mangaId: string): string | undefined
  /** Layout the reader chose for a manga (engine factory hook). */
  getTitleReading(mangaId: string): ReadingState | undefined
}
