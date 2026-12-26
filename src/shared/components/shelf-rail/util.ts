/**
 * Pure helpers of the shelf rail.
 *
 * @module shared/components/shelf-rail/util
 */
import type { RailMetrics, RailState } from './types'

/**
 * Where a rail's track stands.
 *
 * @param metrics - The track's scroll position and widths
 * @returns Progress from 0 to 1 and whether each end is reached
 */
export const getRailState = ({
  scrollLeft,
  scrollWidth,
  clientWidth,
}: RailMetrics): RailState => {
  const max = scrollWidth - clientWidth
  // Snap points and subpixel widths stop a pixel short of either end.
  if (max <= 1) return { progress: 0, atStart: true, atEnd: true }
  const atStart = scrollLeft <= 1
  const atEnd = scrollLeft >= max - 1
  let progress = scrollLeft / max
  if (atStart) progress = 0
  else if (atEnd) progress = 1
  return { progress, atStart, atEnd }
}
