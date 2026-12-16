/**
 * Page stepping, by page or by spread.
 *
 * @module domains/player/engines/manga/navigation/util
 */

/**
 * Next page index after moving one step, or `null` past either end.
 *
 * @param position - Current page index
 * @param delta - `1` forward, `-1` backward
 * @param count - Pages in the chapter
 * @param spreads - Spread groups when in double-page mode, else `null`
 */
export const stepPosition = (
  position: number,
  delta: 1 | -1,
  count: number,
  spreads: readonly number[][] | null
): number | null => {
  if (spreads) {
    const current = spreads.findIndex((group) => group.includes(position))
    const target = spreads[current + delta]
    return target ? target[0] : null
  }
  const target = position + delta
  return target >= 0 && target < count ? target : null
}

/**
 * Clamps a page into the whole index `0..count-1` (0 for an empty chapter or
 * a non-finite value). A fraction is floored: a page is never half-read.
 */
export const clampPage = (page: number, count: number): number =>
  Number.isFinite(page)
    ? Math.min(Math.max(Math.floor(page), 0), Math.max(count - 1, 0))
    : 0
