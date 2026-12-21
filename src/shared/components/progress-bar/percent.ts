/**
 * Percent helper of the progress bar.
 *
 * @module shared/components/progress-bar/percent
 */

/** A whole number from 0 to 100; anything that is not a number is 0. */
export const clampPercent = (value: number): number =>
  Number.isFinite(value) ? Math.round(Math.min(100, Math.max(0, value))) : 0
