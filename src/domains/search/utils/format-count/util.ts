/**
 * Compact count badges of the search page (catalog tabs, filter options).
 *
 * @module domains/search/utils/format-count/util
 */

/**
 * Compact count for a tab or filter badge.
 *
 * @param count - Raw hit count
 * @returns `950`, `1.2K`, `29K`, `1.3M`
 * @example
 * formatTabCount(29_400) // '29K'
 */
export const formatTabCount = (count: number): string =>
  new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: count < 10_000 || count >= 1_000_000 ? 1 : 0,
  }).format(count)
