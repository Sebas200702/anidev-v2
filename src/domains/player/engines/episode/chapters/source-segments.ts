/**
 * Merges the playing source's own skip segments with the fetched ones.
 *
 * @module domains/player/engines/episode/chapters/source-segments
 */
import type { SkipSegment } from '@anime/services/skip-times'

/** A source segment may end this far past the media and still belong to it. */
const END_TOLERANCE_SECONDS = 2

/**
 * Per kind, the source's segments win; the fetched ones fill the other kinds.
 *
 * @param own - Segments of the playing file, already validated by the server
 * @returns `own` segments that fit `duration` (clamped to it), then the
 * fetched segments of the kinds they do not cover
 */
export const mergeSkipSegments = (
  own: readonly SkipSegment[] | undefined,
  fetched: readonly SkipSegment[],
  duration: number
): readonly SkipSegment[] => {
  const usable = (own ?? [])
    .filter((s) => s.endSeconds <= duration + END_TOLERANCE_SECONDS)
    .map((s) => ({ ...s, endSeconds: Math.min(s.endSeconds, duration) }))
  const covered = new Set(usable.map((s) => s.kind))
  return [...usable, ...fetched.filter((s) => !covered.has(s.kind))]
}
