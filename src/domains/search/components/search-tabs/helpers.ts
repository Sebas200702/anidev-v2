/**
 * Helpers of the catalog tabs.
 *
 * @module domains/search/components/search-tabs/helpers
 */

/** Compact count for a tab badge: `950`, `1.2K`, `29K`, `1.3M`. */
export const formatTabCount = (count: number): string =>
  new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: count < 10_000 || count >= 1_000_000 ? 1 : 0,
  }).format(count)
