/**
 * Maps AniSkip results to skip segments for one specific video.
 *
 * @module anime/services/skip-times/aniskip-mapper
 * @remarks
 * AniSkip stores timestamps per release cut, keyed by `episodeLength`. A cut
 * whose length differs from the video being played has shifted timestamps, so
 * results outside {@link LENGTH_TOLERANCE_SECONDS} of the real duration are
 * dropped instead of applied.
 */
import type {
  AniSkipResponse,
  SkipSegment,
  SkipSegmentKind,
} from './skip-times-types'

/** Max difference between AniSkip's `episodeLength` and the video duration. */
export const LENGTH_TOLERANCE_SECONDS = 5

const KIND_BY_SKIP_TYPE: Readonly<Record<string, SkipSegmentKind>> = {
  op: 'Opening',
  'mixed-op': 'Opening',
  ed: 'Ending',
  'mixed-ed': 'Ending',
  recap: 'Recap',
}

/**
 * Returns the segments that match the video, sorted by start time, clamped to
 * `[0, durationSeconds]`, one per kind (the closest cut wins).
 */
export const mapAniSkipSegments = (
  response: AniSkipResponse,
  durationSeconds: number
): SkipSegment[] => {
  if (!response.found || !response.results) return []

  const best = new Map<
    SkipSegmentKind,
    { segment: SkipSegment; diff: number }
  >()
  for (const result of response.results) {
    const kind = KIND_BY_SKIP_TYPE[result.skipType]
    if (!kind) continue
    const diff = Math.abs(result.episodeLength - durationSeconds)
    if (diff > LENGTH_TOLERANCE_SECONDS) continue

    const startSeconds = Math.max(0, result.interval.startTime)
    const endSeconds = Math.min(durationSeconds, result.interval.endTime)
    if (endSeconds <= startSeconds) continue

    const current = best.get(kind)
    if (!current || diff < current.diff) {
      best.set(kind, { segment: { kind, startSeconds, endSeconds }, diff })
    }
  }

  return [...best.values()]
    .map(({ segment }) => segment)
    .toSorted((a, b) => a.startSeconds - b.startSeconds)
}
