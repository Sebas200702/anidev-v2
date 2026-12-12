/**
 * Mutable reading layout: mode and direction.
 *
 * @module domains/player/engines/manga/reading/service
 */
import type { ReadingDirection, ReadingMode, ReadingState } from '../types'
import { defaultDirection, defaultMode } from './util'

/** Holds the layout the reader renders, seeded from the manga type. */
export class ReadingSettings {
  private current: ReadingState

  constructor(mangaType?: string) {
    const direction = defaultDirection(mangaType)
    this.current = { direction, mode: defaultMode(direction) }
  }

  get state(): ReadingState {
    return { ...this.current }
  }

  setMode(mode: ReadingMode): void {
    this.current = { ...this.current, mode }
  }

  setDirection(direction: ReadingDirection): void {
    this.current = { ...this.current, direction }
  }
}
