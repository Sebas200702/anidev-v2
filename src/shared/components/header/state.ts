/**
 * Full/condensed state machine for the sticky header.
 *
 * @module shared/components/header/state
 */
import {
  HEADER_CONDENSE_AT,
  HEADER_EXPAND_AT,
  HEADER_MIN_SCROLL_RANGE,
} from './constants'

export type HeaderState = 'full' | 'condensed'

export interface HeaderScrollSnapshot {
  state: HeaderState
  scrollTop: number
  /** Scrollable distance of the container (`scrollHeight - clientHeight`). */
  scrollRange: number
}

/**
 * Decides the header state for a scroll position.
 *
 * @param snapshot - Current state plus the container's scroll metrics
 * @returns The state the header should show
 *
 * @remarks
 * Two thresholds (hysteresis): condensing shrinks the header and shifts the
 * content, so a single threshold would flip back and forth around it. Pages
 * without enough scroll room always stay full.
 *
 * @example
 * ```typescript
 * getNextHeaderState({ state: 'full', scrollTop: 120, scrollRange: 2000 })
 * // 'condensed'
 * ```
 */
export const getNextHeaderState = ({
  state,
  scrollTop,
  scrollRange,
}: HeaderScrollSnapshot): HeaderState => {
  if (scrollRange < HEADER_MIN_SCROLL_RANGE) return 'full'
  if (state === 'full' && scrollTop > HEADER_CONDENSE_AT) return 'condensed'
  if (state === 'condensed' && scrollTop < HEADER_EXPAND_AT) return 'full'
  return state
}
