/**
 * Constants of the shelf rail.
 *
 * @module shared/components/shelf-rail/constants
 */

/**
 * Share of the visible track one prev/next click scrolls: a whole page, so
 * (with snap points) the next set of cards lands fully in view.
 */
export const SHELF_RAIL_SCROLL_RATIO = 1

/**
 * Whole cards per page by breakpoint, per card shape. The track splits its
 * width into exactly that many columns, so no card is ever cut at the edge.
 */
export const SHELF_RAIL_COLUMNS = {
  poster:
    '[--rail-cols:2] sm:[--rail-cols:3] md:[--rail-cols:4] lg:[--rail-cols:5] xl:[--rail-cols:6] 2xl:[--rail-cols:7]',
  square:
    '[--rail-cols:2] md:[--rail-cols:3] lg:[--rail-cols:4] xl:[--rail-cols:5] 2xl:[--rail-cols:6]',
} as const

/** Selector of a rail's prev/next button. */
export const SHELF_RAIL_BUTTON_SELECTOR = '[data-rail-scroll]'

/** Selector of a rail (the root holding the track). */
export const SHELF_RAIL_SELECTOR = '[data-shelf-rail]'

/** Selector of a rail's scrolling track. */
export const SHELF_RAIL_TRACK_SELECTOR = '[data-rail-track]'
