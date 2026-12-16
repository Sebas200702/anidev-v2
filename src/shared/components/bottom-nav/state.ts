/**
 * Hide-on-scroll state machine and active-tab matching for the tab bar.
 *
 * @module shared/components/bottom-nav/state
 */
import {
  BOTTOM_NAV_HIDE_DISTANCE,
  BOTTOM_NAV_REVEAL_AT,
  BOTTOM_NAV_SHOW_DISTANCE,
} from './constants'

export interface BottomNavState {
  hidden: boolean
  /**
   * Scroll offset the current travel is measured from: the furthest point
   * reached in the direction that keeps the present state.
   */
  anchor: number
}

/**
 * Next bar state for a scroll position.
 *
 * @param state - Current state
 * @param scrollTop - Scroll offset of the shell container
 * @returns The state to apply
 *
 * @remarks
 * Travel is measured from an anchor, not per frame, so a slow scroll still
 * hides the bar while jitter and tiny reversals do not flip it. While shown
 * the anchor follows upward movement; while hidden, downward movement.
 *
 * @example
 * ```typescript
 * stepBottomNav({ hidden: false, anchor: 500 }, 530)
 * // { hidden: true, anchor: 530 }
 * ```
 */
export const stepBottomNav = (
  state: BottomNavState,
  scrollTop: number
): BottomNavState => {
  if (scrollTop <= BOTTOM_NAV_REVEAL_AT) {
    return { hidden: false, anchor: scrollTop }
  }
  const delta = scrollTop - state.anchor
  if (delta >= BOTTOM_NAV_HIDE_DISTANCE) {
    return { hidden: true, anchor: scrollTop }
  }
  if (delta <= -BOTTOM_NAV_SHOW_DISTANCE) {
    return { hidden: false, anchor: scrollTop }
  }
  const followsAnchor = state.hidden ? delta > 0 : delta < 0
  return followsAnchor ? { hidden: state.hidden, anchor: scrollTop } : state
}

/**
 * Whether a tab reads as the current one.
 *
 * @param pathname - Current URL path
 * @param match - Path prefixes owned by the tab
 * @param exact - Match only the first entry exactly (Home)
 */
export const isNavTabActive = (
  pathname: string,
  match: readonly string[],
  exact = false
): boolean =>
  exact
    ? pathname === match[0]
    : match.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
      )
