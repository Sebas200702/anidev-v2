/**
 * What runs after a source opened: selection, subtitles and quality.
 *
 * @module domains/player/engines/episode/finish-open
 */
import { applyQuality } from './after-load'
import type { EpisodeContext } from './context'
import { publishSelection, subtitlesOf } from './selection'
import { syncSubtitleTracks } from './video'

/** Label of the subtitle track to show. */
export const activeSubtitleLabel = (ctx: EpisodeContext): string | null =>
  subtitlesOf(ctx).find((track) => track.default)?.label ?? null

/**
 * Publishes the session, syncs subtitle tracks and applies the quality
 * preference. A virtual quality opens its sibling source once (never loops).
 *
 * @param position - Where a sibling source must open
 */
export const finishOpen = async (
  ctx: EpisodeContext,
  position: number
): Promise<void> => {
  const { switchTo } = applyQuality(ctx)
  if (switchTo !== undefined) {
    ctx.failover.select(switchTo)
    await ctx.failover.open(position)
    applyQuality(ctx, undefined, false)
  }
  publishSelection(ctx)
  syncSubtitleTracks(
    ctx.video,
    subtitlesOf(ctx),
    activeSubtitleLabel(ctx),
    ctx.createTrack
  )
  ctx.watchCues?.()
  ctx.refreshPreview?.()
}
