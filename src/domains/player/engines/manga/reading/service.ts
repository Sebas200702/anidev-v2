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

/** Content type a layout belongs to: webtoon strips vs paged books. */
type LayoutGroup = 'vertical' | 'paged'

const groupOf = (direction: ReadingDirection): LayoutGroup =>
  direction === 'vertical' ? 'vertical' : 'paged'

/** Holds the layout the reader renders, seeded from the manga type. */
export class ReadingSettings {
  private current: ReadingState
  private isNarrow = false
  /** The viewer's explicit layout, kept apart for strips and paged books. */
  private readonly chosen: Partial<Record<LayoutGroup, ReadingState>> = {}

  constructor(mangaType?: string) {
    this.current = this.seed(mangaType)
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

  /**
   * Re-seeds from the manga type: the layout the viewer chose for that kind
   * of content (strip or paged), else the type's default.
   */
  applyDefaults(mangaType?: string): void {
    this.current = this.seed(mangaType)
  }

  /** Applies a change the viewer made and remembers it for its content type. */
  choose(change: Partial<ReadingState>): void {
    this.current = { ...this.current, ...change }
    this.chosen[groupOf(this.current.direction)] = this.current
  }

  /** Shows a layout for the current title only (a per-title preference). */
  override(state: ReadingState): void {
    this.current = { ...state }
  }

  setMode(mode: ReadingMode): void {
    this.choose({ mode })
  }

  setDirection(direction: ReadingDirection): void {
    this.choose({ direction })
  }

  private seed(mangaType?: string): ReadingState {
    const direction = defaultDirection(mangaType)
    return (
      this.chosen[groupOf(direction)] ?? {
        direction,
        mode: defaultMode(direction),
      }
    )
  }
}
