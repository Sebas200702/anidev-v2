/**
 * trace.moe result grouping: hits of one file within 5 s become one match.
 *
 * @module lib/scene-fingerprint/group-matches
 */

export interface Hit {
  /** Index of the indexed file (episode). */
  file: number
  ptsMs: number
  distance: number
}

export interface Match extends Hit {
  /** First and last hit time merged into this match. */
  fromMs: number
  toMs: number
}

/**
 * Merges hits per file (a hit within `windowMs` of the previous one of the
 * same file joins its group), keeps the minimum distance of each group and
 * returns the `limit` best groups by ascending distance.
 */
export const groupMatches = (
  hits: readonly Hit[],
  windowMs = 5000,
  limit = 10
): Match[] => {
  const sorted = [...hits].sort(
    (a, b) => a.file - b.file || a.ptsMs - b.ptsMs || a.distance - b.distance
  )
  const groups: Match[] = []
  let current: Match | null = null
  for (const h of sorted) {
    if (
      current &&
      current.file === h.file &&
      h.ptsMs - current.toMs <= windowMs
    ) {
      current.toMs = h.ptsMs
      if (h.distance < current.distance) {
        current.distance = h.distance
        current.ptsMs = h.ptsMs
      }
    } else {
      current = { ...h, fromMs: h.ptsMs, toMs: h.ptsMs }
      groups.push(current)
    }
  }
  return groups
    .sort(
      (a, b) => a.distance - b.distance || a.file - b.file || a.ptsMs - b.ptsMs
    )
    .slice(0, limit)
}
