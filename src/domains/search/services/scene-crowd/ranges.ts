/**
 * Pure media-range math for the wanted ranges (S29).
 *
 * @module domains/search/services/scene-crowd/ranges
 */
import type { MediaRange } from './types'

/** `whole` minus every `covered` range, ascending and non-empty pieces only. */
export const subtractRanges = (
  whole: MediaRange,
  covered: MediaRange[]
): MediaRange[] => {
  const sorted = [...covered].sort((a, b) => a.startMs - b.startMs)
  const out: MediaRange[] = []
  let cursor = whole.startMs
  for (const range of sorted) {
    if (range.endMs <= cursor) continue
    if (range.startMs >= whole.endMs) break
    if (range.startMs > cursor)
      out.push({ startMs: cursor, endMs: range.startMs })
    cursor = Math.max(cursor, range.endMs)
  }
  if (cursor < whole.endMs) out.push({ startMs: cursor, endMs: whole.endMs })
  return out
}

/** `true` when `[startMs, endMs]` touches any half-open `ranges` entry. */
export const intersectsAny = (
  ranges: MediaRange[],
  startMs: number,
  endMs: number
): boolean => ranges.some((r) => r.startMs <= endMs && startMs < r.endMs)
