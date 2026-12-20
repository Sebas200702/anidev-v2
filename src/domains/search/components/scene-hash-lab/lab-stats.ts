/**
 * Pure statistics of the scene-hash lab.
 *
 * @module domains/search/components/scene-hash-lab/lab-stats
 */

/** Percentile `p` (0-100, nearest rank) of `xs`; `0` when empty. */
export const percentile = (xs: number[], p: number): number => {
  if (xs.length === 0) return 0
  const sorted = [...xs].sort((a, b) => a - b)
  const rank = Math.ceil((p / 100) * sorted.length) - 1
  return sorted[Math.min(sorted.length - 1, Math.max(0, rank))]
}

/** Counts per bin of `width`; the last bin collects everything above. */
export const histogram = (
  values: number[],
  width: number,
  bins: number
): number[] => {
  const counts = new Array<number>(bins).fill(0)
  for (const v of values) counts[Math.min(bins - 1, Math.floor(v / width))]++
  return counts
}

/** Share (0-100) of `values` at or under `max`; `0` when empty. */
export const percentWithin = (values: number[], max: number): number =>
  values.length === 0
    ? 0
    : (100 * values.filter((v) => v <= max).length) / values.length

/** Upload bytes of a whole episode at `fps` for `bytesPerFrame`. */
export const projectEpisodeBytes = (
  bytesPerFrame: number,
  minutes = 24,
  fps = 3
): number => Math.round(bytesPerFrame * minutes * 60 * fps)
