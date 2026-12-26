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
 * Whole cards per page by breakpoint, per card shape: from 640px the track
 * splits its width into exactly that many columns. Phones show part of the
 * next card instead (`max-sm:auto-cols-*`).
 */
export const SHELF_RAIL_COLUMNS = {
  poster:
    'max-sm:auto-cols-[42%] sm:[--rail-cols:3] md:[--rail-cols:4] lg:[--rail-cols:5] xl:[--rail-cols:6] 2xl:[--rail-cols:7]',
  wide: 'max-sm:auto-cols-[42%] sm:[--rail-cols:2] md:[--rail-cols:3] xl:[--rail-cols:4] 2xl:[--rail-cols:5]',
  /** Square cards, two rows of two on phones. */
  pairs:
    'max-sm:auto-cols-[calc(50%-var(--rail-gap)/2)] max-sm:grid-rows-2 sm:[--rail-cols:2] md:[--rail-cols:3] lg:[--rail-cols:4] xl:[--rail-cols:5] 2xl:[--rail-cols:6]',
  /** The music landing's season themes: a 2x2 grid on phones. */
  quad: 'max-md:grid-flow-row max-md:grid-cols-2 max-md:gap-y-6 max-md:overflow-visible max-md:[&>li:nth-child(n+5)]:hidden md:[--rail-cols:3] min-[68.75rem]:[--rail-cols:4] min-[68.75rem]:[--rail-gap:--spacing(8)]',
  square:
    'max-sm:auto-cols-[66%] sm:[--rail-cols:2] md:[--rail-cols:3] lg:[--rail-cols:4] xl:[--rail-cols:5] 2xl:[--rail-cols:6]',
} as const

/**
 * `<img sizes>` of one card per shape, mirroring {@link SHELF_RAIL_COLUMNS}:
 * the viewport minus the `page-gutter` of both sides (16 / 24 / 40 / 64 / 80 /
 * 128 px; past 1920px the content is a fixed 1600px) and the rail gaps
 * (`gap-3.5` / `md:gap-5`), split by columns.
 */
export const SHELF_RAIL_SIZES = {
  poster: [
    '(min-width: 1920px) calc((1600px - 120px) / 7)',
    '(min-width: 1536px) calc((100vw - 376px) / 7)',
    '(min-width: 1280px) calc((100vw - 260px) / 6)',
    '(min-width: 1024px) calc((100vw - 208px) / 5)',
    '(min-width: 768px) calc((100vw - 140px) / 4)',
    '(min-width: 640px) calc((100vw - 80px) / 3)',
    '42vw',
  ].join(', '),
  wide: [
    '(min-width: 1920px) calc((1600px - 80px) / 5)',
    '(min-width: 1536px) calc((100vw - 296px) / 5)',
    '(min-width: 1280px) calc((100vw - 200px) / 4)',
    '(min-width: 768px) calc((100vw - 140px) / 3)',
    '(min-width: 640px) calc((100vw - 64px) / 2)',
    '42vw',
  ].join(', '),
  square: [
    '(min-width: 1920px) calc((1600px - 100px) / 6)',
    '(min-width: 1536px) calc((100vw - 356px) / 6)',
    '(min-width: 1280px) calc((100vw - 240px) / 5)',
    '(min-width: 1024px) calc((100vw - 188px) / 4)',
    '(min-width: 768px) calc((100vw - 120px) / 3)',
    '(min-width: 640px) calc((100vw - 64px) / 2)',
    '66vw',
  ].join(', '),
} as const

/** Selector of a rail's prev/next button. */
export const SHELF_RAIL_BUTTON_SELECTOR = '[data-rail-scroll]'

/** Selector of a rail (the root holding the track). */
export const SHELF_RAIL_SELECTOR = '[data-shelf-rail]'

/** Selector of a rail's scrolling track. */
export const SHELF_RAIL_TRACK_SELECTOR = '[data-rail-track]'
