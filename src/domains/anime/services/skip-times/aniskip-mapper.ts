/**
 * Maps AniSkip results to skip segments for one specific video.
 *
 * @module anime/services/skip-times/aniskip-mapper
 * @remarks
 * AniSkip stores timestamps per release cut, keyed by `episodeLength`. A cut
 * whose length differs from the video being played has shifted timestamps, so
 * results outside {@link LENGTH_TOLERANCE_SECONDS} of the real duration are
 * dropped instead of applied.
 *
 * A `mixed-op` / `mixed-ed` entry is often a short bumper over the episode, not
 * the whole theme: it never replaces a full `op` / `ed` entry, and alone it
 * needs {@link MIN_MIXED_SECONDS} to be served.
 */
import type {
  AniSkipResponse,
  SkipSegment,
  SkipSegmentKind,
} from './skip-times-types'

/** Max difference between AniSkip's `episodeLength` and the video duration. */
export const LENGTH_TOLERANCE_SECONDS = 5

/** Shortest `mixed-op` / `mixed-ed` served as an Opening or Ending. */
const MIN_MIXED_SECONDS = 60

const KIND_BY_SKIP_TYPE: Readonly<Record<string, SkipSegmentKind>> = {
  op: 'Opening',
  'mixed-op': 'Opening',
  ed: 'Ending',
  'mixed-ed': 'Ending',
  recap: 'Recap',
}

interface Candidate {
  readonly segment: SkipSegment
  readonly diff: number
  readonly isMixed: boolean
}

const isBetter = (next: Candidate, current: Candidate | undefined): boolean => {
  if (!current) return true
  if (next.isMixed !== current.isMixed) return current.isMixed
  return next.diff < current.diff
}

/**
 * Returns the segments that match the video, sorted by start time, clamped to
 * `[0, durationSeconds]`, one per kind (a full entry beats a mixed one, then
 * the closest cut wins).
 */
export const mapAniSkipSegments = (
  response: AniSkipResponse,
  durationSeconds: number
): SkipSegment[] => {
  if (!response.found || !response.results) return []

  const best = new Map<SkipSegmentKind, Candidate>()
  for (const result of response.results) {
    const kind = KIND_BY_SKIP_TYPE[result.skipType]
    if (!kind) continue
    const diff = Math.abs(result.episodeLength - durationSeconds)
    if (diff > LENGTH_TOLERANCE_SECONDS) continue

    const startSeconds = Math.max(0, result.interval.startTime)
    const endSeconds = Math.min(durationSeconds, result.interval.endTime)
    if (endSeconds <= startSeconds) continue
    const isMixed = result.skipType.startsWith('mixed-')
    if (isMixed && endSeconds - startSeconds < MIN_MIXED_SECONDS) continue

    const segment = { kind, startSeconds, endSeconds }
    const candidate = { segment, diff, isMixed }
    if (isBetter(candidate, best.get(kind))) best.set(kind, candidate)
  }

  return [...best.values()]
    .map(({ segment }) => segment)
    .toSorted((a, b) => a.startSeconds - b.startSeconds)
}
