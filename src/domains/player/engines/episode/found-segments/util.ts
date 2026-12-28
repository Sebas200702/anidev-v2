/**
 * The segments found for each source of the episode, kept once the files
 * they were found with leave the list.
 *
 * @module domains/player/engines/episode/found-segments/util
 */
import type { SkipSegment } from '@anime/services/skip-times'
import type { EpisodeContext } from '@player/engines/episode/context'

interface Found {
  segment: SkipSegment
  /** Subtitle files it was aligned with. */
  files: readonly string[]
}

/** By the signal of the load: a new episode starts empty. */
const held = new WeakMap<AbortSignal, Map<string, Found>>()

/** Files proved to be timed for another cut. */
const wrong = new WeakMap<EpisodeContext, Set<string>>()

/** What was aligned with `file` is not used again. */
export const distrust = (ctx: EpisodeContext, file: string): void => {
  wrong.set(ctx, (wrong.get(ctx) ?? new Set()).add(file))
}

/** Bound to the current load: a late find never reaches the next episode. */
export const foundSegments = (ctx: EpisodeContext, sourceId = '') => {
  const { signal } = ctx.controller
  const found = held.get(signal) ?? new Map<string, Found>()
  held.set(signal, found)
  return {
    /** Keeps them and hands them back. */
    keep: (segments: SkipSegment[], files: readonly string[] = []) => {
      for (const segment of segments)
        found.set(`${sourceId}|${segment.kind}`, { segment, files })
      return segments
    },
    recall: (): SkipSegment[] =>
      [...found]
        .filter(
          ([key, { files }]) =>
            key.startsWith(`${sourceId}|`) &&
            !files.some((file) => wrong.get(ctx)?.has(file))
        )
        .map(([, { segment }]) => segment),
  }
}
