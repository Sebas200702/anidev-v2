/**
 * The skip segments gathered for one opened source.
 *
 * @module domains/player/engines/episode/chapter-run/util
 */
import type { SkipSegment } from '@anime/services/skip-times'
import {
  buildChapterCues,
  mergeSkipSegments,
} from '@player/engines/episode/chapters'
import type { EpisodeContext } from '@player/engines/episode/context'
import { foundSegments } from '@player/engines/episode/found-segments'
import {
  movedSegments,
  sameFileSegments,
} from '@player/engines/episode/moved-segments'
import { patchSession } from '@player/engines/episode/session'
import type { EpisodePlaybackSource } from '@player/engines/episode/types'

/** The kinds worth moving from another cut. */
const MOVABLE: readonly SkipSegment['kind'][] = ['Opening', 'Ending']

export interface ChapterRun {
  source: EpisodePlaybackSource | undefined
  signal: AbortSignal
  duration: number
  /** The source's own segments and those of the same file. */
  known: readonly SkipSegment[]
  moved: readonly SkipSegment[]
  fetched: readonly SkipSegment[]
  shown: readonly SkipSegment[]
}

/** The segments of the same file, kept for when that source leaves. */
const twins = (ctx: EpisodeContext, source?: EpisodePlaybackSource) =>
  foundSegments(ctx, source?.id).keep(sameFileSegments(ctx, source))

export const createRun = (
  ctx: EpisodeContext,
  source: EpisodePlaybackSource | undefined,
  duration: number
): ChapterRun => {
  const own = mergeSkipSegments(source?.skipTimes, twins(ctx, source), duration)
  const { recall } = foundSegments(ctx, source?.id)
  return {
    source,
    signal: ctx.controller.signal,
    duration,
    known: mergeSkipSegments(own, recall(), duration),
    moved: [],
    fetched: [],
    shown: [],
  }
}

export const isStaleRun = (ctx: EpisodeContext, run: ChapterRun): boolean =>
  run.signal.aborted || ctx.playing !== run.source

export const publishRun = (ctx: EpisodeContext, run: ChapterRun): void => {
  if (isStaleRun(ctx, run)) return
  const ours = mergeSkipSegments(run.known, run.moved, run.duration)
  run.shown = mergeSkipSegments(ours, run.fetched, run.duration)
  patchSession({ chapters: buildChapterCues(run.shown, run.duration) })
}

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

/** Adds late finds, unless the viewer is inside what they would replace. */
const add = (
  ctx: EpisodeContext,
  run: ChapterRun,
  held: readonly SkipSegment[],
  found: readonly SkipSegment[]
): readonly SkipSegment[] => {
  const position = ctx.video.currentTime
  const free = found.filter((next) => !isInUse(run.shown, next, position))
  return mergeSkipSegments(held, free, run.duration)
}

/** Takes what a source of the same file, listed since, knows. */
export const addSameFile = (ctx: EpisodeContext, run: ChapterRun): void => {
  const known = add(ctx, run, run.known, twins(ctx, run.source))
  if (known.length === run.known.length) return
  run.known = known
  publishRun(ctx, run)
}

/** Moves the missing opening or ending from another cut, in the background. */
export const findMoved = (ctx: EpisodeContext, run: ChapterRun): void => {
  const have = [...run.known, ...run.moved]
  const missing = MOVABLE.filter(
    (kind) => !have.some((segment) => segment.kind === kind)
  )
  if (!run.source || missing.length === 0) return
  void movedSegments(ctx, run.source, missing, run.duration)
    .then((found) => {
      if (found.length === 0 || isStaleRun(ctx, run)) return
      run.moved = add(ctx, run, run.moved, found)
      publishRun(ctx, run)
    })
    .catch(() => undefined)
}
