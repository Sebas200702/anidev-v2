/**
 * Source ordering and labelling helpers of the episode engine.
 *
 * @module domains/player/engines/episode/source-order/util
 * @remarks
 * Extracted from the legacy hls.js player, which is gone.
 */
import type { EpisodePlaybackSource } from '../types'

/** Audio group of an episode's sources. */
export type AudioGroup = 'sub' | 'dub'

/** Sources ascending by priority; ties break by id. */
export const sortSourcesByPriority = (
  sources: ReadonlyArray<EpisodePlaybackSource>
): EpisodePlaybackSource[] =>
  [...sources].sort(
    (a, b) => a.priority - b.priority || a.id.localeCompare(b.id)
  )

/** First audio group that has sources: `sub`, then `dub`, else `null`. */
export const resolveInitialAudio = (sources: {
  sub: readonly unknown[]
  dub: readonly unknown[]
}): AudioGroup | null => {
  if (sources.sub.length > 0) return 'sub'
  if (sources.dub.length > 0) return 'dub'
  return null
}

/** Server name (or provider) with the quality in parentheses, if any. */
export const formatSourceLabel = (source: EpisodePlaybackSource): string => {
  const base = source.serverName?.trim() || source.provider
  return source.quality ? `${base} (${source.quality})` : base
}
