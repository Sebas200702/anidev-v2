/**
 * Pure logic behind the {@link TrackProgress} panel.
 *
 * @module domains/user/components/track-progress/helpers
 */

/**
 * Watched share of the total, as a whole percent in `[0, 100]`.
 *
 * @remarks
 * An unknown total (`0`, airing shows) yields `0` so the bar stays empty
 * instead of dividing by zero.
 *
 * @example
 * ```ts
 * getProgressPercent(1, 3) // 33
 * getProgressPercent(30, 24) // 100
 * ```
 */
export const getProgressPercent = (watched: number, total: number): number => {
  if (total <= 0) return 0
  const percent = Math.round((watched / total) * 100)
  return Math.min(100, Math.max(0, percent))
}

/**
 * Visible progress copy: `n / total episodes`, or `n episodes` when the total
 * is unknown.
 */
export const formatProgressLabel = (watched: number, total: number): string =>
  total > 0 ? `${watched} / ${total} episodes` : `${watched} episodes`
