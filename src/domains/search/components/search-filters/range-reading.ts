/**
 * Reading of the minimum-score slider.
 *
 * @module domains/search/components/search-filters/range-reading
 */

/** `0` → `Any score`, `8.5` → `8.5 and up`. */
export const formatRangeReading = (value: number): string =>
  value > 0 ? `${value} and up` : 'Any score'
