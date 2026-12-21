/**
 * Full/condensed state machine for the sticky header.
 *
 * @module layouts/components/header/state
 */
import {
  HEADER_CONDENSE_AT,
  HEADER_EXPAND_AT,
  HEADER_MAX_SHRINK,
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
 * without enough scroll room always stay full. The room check is also
 * hysteretic: the condensed header's own range is smaller by the height it
 * gave up, so it is compared against a lowered minimum.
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
  const minRange =
    state === 'condensed'
      ? HEADER_MIN_SCROLL_RANGE - HEADER_MAX_SHRINK
      : HEADER_MIN_SCROLL_RANGE
  if (scrollRange < minRange) return 'full'
  if (state === 'full' && scrollTop > HEADER_CONDENSE_AT) return 'condensed'
  if (state === 'condensed' && scrollTop < HEADER_EXPAND_AT) return 'full'
  return state
}
