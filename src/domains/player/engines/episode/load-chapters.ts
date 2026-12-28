/**
 * The skip chapters of the source that opened.
 *
 * @module domains/player/engines/episode/load-chapters
 */
import type { SkipSegment } from '@anime/services/skip-times'
import { buildChapterCues, mergeSkipSegments } from './chapters'
import type { EpisodeContext } from './context'
import { movedSegments, sameFileSegments } from './moved-segments'
import { patchSession } from './session'

/** The kinds worth moving from another cut. */
const MOVABLE: readonly SkipSegment['kind'][] = ['Opening', 'Ending']

/**
 * Whether the viewer is already being offered this very segment: replacing it
 * would show the skip button, or skip, a second time.
 */
const isInUse = (
  shown: readonly SkipSegment[],
  next: SkipSegment,
  position: number
): boolean =>
  shown.some(
    (held) =>
      held.kind === next.kind &&
      position >= held.startSeconds &&
      held.startSeconds < next.endSeconds &&
      next.startSeconds < held.endSeconds
  )

/**
 * Loads the skip segments and publishes them as chapters.
 *
 * @remarks
 * Runs after every source open (first load, failover, language, quality or
 * room-version switch), since each source has its own duration. A stale
 * answer never patches a newer source. Per kind: the source's own segment,
 * one of the same file, one moved from another cut, then the fetched one.
 * What is known is published at once; each later answer patches it again.
 */
export const loadChapters = async (
  ctx: EpisodeContext,
  duration: number,
  fetchSegments: (
    malId: number,
    number: number,
    duration: number,
    signal: AbortSignal
  ) => Promise<readonly SkipSegment[]>
): Promise<void> => {
  const payload = ctx.item?.payload
  // Read before the await: both belong to the source being loaded.
  const { signal } = ctx.controller
  const source = ctx.playing
  // `NaN` until the media says how long it lasts.
  if (!payload || Number.isNaN(duration) || duration <= 0) return
  const known = mergeSkipSegments(
    source?.skipTimes,
    sameFileSegments(ctx, source),
    duration
  )
  let moved: readonly SkipSegment[] = []
  let fetched: readonly SkipSegment[] = []
  let shown: readonly SkipSegment[] = []
  const isStale = () => signal.aborted || ctx.playing !== source
  const publish = () => {
    if (isStale()) return
    const ours = mergeSkipSegments(known, moved, duration)
    shown = mergeSkipSegments(ours, fetched, duration)
    patchSession({ chapters: buildChapterCues(shown, duration) })
  }
  if (known.length > 0) publish()
  const missing = MOVABLE.filter(
    (kind) => !known.some((segment) => segment.kind === kind)
  )
  if (source && missing.length > 0)
    void movedSegments(ctx, source, missing, duration)
      .then((found) => {
        if (found.length === 0 || isStale()) return
        const position = ctx.video.currentTime
        moved = found.filter((next) => !isInUse(shown, next, position))
        publish()
      })
      .catch(() => undefined)
  fetched = await fetchSegments(
    payload.malId,
    payload.number,
    duration,
    signal
  ).catch(() => [])
  publish()
}
