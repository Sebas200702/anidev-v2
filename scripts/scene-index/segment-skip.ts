/**
 * Pure planner of the op/ed segment skip (S22): which HLS segments of an
 * episode are downloaded, which frames are dropped and which intervals are
 * tagged.
 *
 * @module scripts/scene-index/segment-skip
 *
 * @remarks
 * An interval (AniSkip `op`/`ed`) is decided per episode from a content probe
 * (see `oped-theme.ts`): `skip` (a theme already indexed for this anime: its
 * segments are neither downloaded nor decoded), `index` (a new theme: the
 * whole interval is indexed and tagged) or `plain` (too short to hold a whole
 * segment: indexed like any other part of the episode, untagged).
 * A segment counts as inside an interval when it lies entirely within the
 * interval shrunk by {@link EDGE_TOLERANCE_SEC} on both sides, so a boundary
 * that AniSkip places a little too wide never hides story frames.
 */

export type SegmentType = 'op' | 'ed'

/** One AniSkip interval of the episode, seconds from its start. */
export interface SkipInterval {
  type: SegmentType
  startSec: number
  endSec: number
}

/** A playlist segment on the episode timeline, seconds. */
export interface TimedSegment {
  start: number
  end: number
}

/** Inward tolerance of the "segment is inside the interval" test, seconds. */
export const EDGE_TOLERANCE_SEC = 1

/** Segments probed per interval (about 4-8 s of video). */
export const PROBE_SEGMENTS = 2

/** Inclusive segment index range. */
export interface SegmentRange {
  from: number
  to: number
}

/** Timeline of a playlist whose first segment starts at `firstStart`. */
export const timeline = (
  durations: readonly number[],
  firstStart: number
): TimedSegment[] => {
  let at = firstStart
  return durations.map((d) => {
    const seg = { start: at, end: at + d }
    at += d
    return seg
  })
}

/** Segments entirely inside the (shrunk) interval, or `null` when none. */
export const interiorRange = (
  segs: readonly TimedSegment[],
  iv: SkipInterval,
  tol = EDGE_TOLERANCE_SEC
): SegmentRange | null => {
  let from = -1
  let to = -1
  segs.forEach((s, i) => {
    if (s.start >= iv.startSec + tol && s.end <= iv.endSec - tol) {
      if (from < 0) from = i
      to = i
    }
  })
  return from < 0 ? null : { from, to }
}

/** Segment indexes probed in the middle of `range` (all when it is shorter). */
export const probeIndexes = (
  range: SegmentRange,
  count = PROBE_SEGMENTS
): number[] => {
  const len = range.to - range.from + 1
  const n = Math.min(count, len)
  const first = range.from + Math.floor((len - n) / 2)
  return Array.from({ length: n }, (_, i) => first + i)
}

/** What happens to one interval of one episode. */
export interface IntervalDecision {
  interval: SkipInterval
  /** Segments inside the interval; `null` for `plain`. */
  range: SegmentRange | null
  action: 'skip' | 'index' | 'plain'
  /** Theme id (`op1`, `ed2`...): matched for `skip`, assigned for `index`. */
  theme?: string
}

export interface SegmentPlan {
  /** Per segment: downloaded and decoded. */
  keep: boolean[]
  /** Maximal runs of kept segments, one ffmpeg pass each. */
  chunks: SegmentRange[]
  skippedSegments: number
  skippedSec: number
  /** Real bounds of the skipped intervals: frames inside are dropped. */
  drop: SkipInterval[]
}

export const planSegments = (
  segs: readonly TimedSegment[],
  decisions: readonly IntervalDecision[]
): SegmentPlan => {
  const keep = segs.map(() => true)
  const drop: SkipInterval[] = []
  for (const d of decisions) {
    if (d.action !== 'skip' || !d.range) continue
    drop.push(d.interval)
    for (let i = d.range.from; i <= d.range.to; i++) keep[i] = false
  }
  const chunks: SegmentRange[] = []
  keep.forEach((k, i) => {
    if (!k) return
    const last = chunks[chunks.length - 1]
    if (last && last.to === i - 1) last.to = i
    else chunks.push({ from: i, to: i })
  })
  const skipped = segs.filter((_, i) => !keep[i])
  return {
    keep,
    chunks,
    skippedSegments: skipped.length,
    skippedSec: skipped.reduce((a, s) => a + (s.end - s.start), 0),
    drop,
  }
}
