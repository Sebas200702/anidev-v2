/**
 * The skip chapters of the source that opened.
 *
 * @module domains/player/engines/episode/load-chapters
 */
import type { SkipSegment } from '@anime/services/skip-times'
import {
  addSameFile,
  createRun,
  findMoved,
  isStaleRun,
  publishRun,
  type ChapterRun,
} from './chapter-run'
import type { EpisodeContext } from './context'

/** What is known about the source that opened last. */
const runs = new WeakMap<EpisodeContext, ChapterRun>()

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
  const run = createRun(ctx, source, duration)
  runs.set(ctx, run)
  if (run.known.length > 0) publishRun(ctx, run)
  findMoved(ctx, run)
  run.fetched = await fetchSegments(
    payload.malId,
    payload.number,
    duration,
    signal
  ).catch(() => [])
  publishRun(ctx, run)
}

/**
 * Looks again for what the files could not give, once more of them are listed.
 * The fetched segments are kept, not asked for again.
 */
export const refreshChapters = (ctx: EpisodeContext): void => {
  const run = runs.get(ctx)
  if (!run || isStaleRun(ctx, run)) return
  addSameFile(ctx, run)
  findMoved(ctx, run)
}
