/**
 * Mutable reading layout: mode and direction.
 *
 * @module domains/player/engines/manga/reading/service
 */
import type {
  ReadingDirection,
  ReadingMode,
  ReadingState,
} from '@player/engines/manga/types'
import { defaultDirection, defaultMode } from './util'

/** Holds the layout the reader renders, seeded from the manga type. */
export class ReadingSettings {
  private current: ReadingState
  private isChosen = false
  private isNarrow = false

  constructor(mangaType?: string) {
    const direction = defaultDirection(mangaType)
    this.current = { direction, mode: defaultMode(direction) }
  }

  get state(): ReadingState {
    return { ...this.current }
  }

  /** Mode to lay out: double page collapses to single on a narrow screen. */
  get effectiveMode(): ReadingMode {
    return this.current.mode === 'double' && this.isNarrow
      ? 'single'
      : this.current.mode
  }

  /** Transient screen fact; never persisted with the chosen layout. */
  setNarrow(isNarrow: boolean): void {
    this.isNarrow = isNarrow
  }

  /** Re-seeds from the manga type unless the reader already chose a layout. */
  applyDefaults(mangaType?: string): void {
    if (this.isChosen) return
    const direction = defaultDirection(mangaType)
    this.current = { direction, mode: defaultMode(direction) }
  }

  setMode(mode: ReadingMode): void {
    this.isChosen = true
    this.current = { ...this.current, mode }
  }

  setDirection(direction: ReadingDirection): void {
    this.isChosen = true
    this.current = { ...this.current, direction }
  }
}
