/**
 * Steps that follow a successful source load: quality and chapters.
 *
 * @module domains/player/engines/episode/after-load
 */
import { isOnMobileData } from '@player/utils/connection'
import type { EpisodeContext } from './context'
import { buildChapterCues, mergeSkipSegments } from './chapters'
import {
  mergeQualityOptions,
  resolveQuality,
  type QualityChoice,
} from './quality'
import { patchSession } from './session'
import type { SkipSegment } from '@anime/services/skip-times'

/** Height of a label such as `1080p`; 0 when it has none. */
const parseQualityHeight = (quality: string | null | undefined): number =>
  Number.parseInt(quality ?? '', 10) || 0

/** What `applyQuality` decided. */
export interface QualityOutcome {
  /** A sibling source that must be opened to reach the wanted quality. */
  switchTo?: string
}

/**
 * Applies the quality preference (E1) to the loaded source.
 *
 * @param choice - Overrides the stored preference (a manual pick)
 * @remarks
 * Re-run after the first load, failover, language change and next episode.
 * A virtual quality (sibling source) is returned, not opened here.
 */
export const applyQuality = (
  ctx: EpisodeContext,
  choice?: QualityChoice,
  canSwitchSource = true
): QualityOutcome => {
  const own = parseQualityHeight(ctx.playing?.quality)
  let known: number[] = []
  if (ctx.heights.length > 0) known = ctx.heights
  else if (own) known = [own]
  const options = mergeQualityOptions(known, ctx.playing?.alternativeQualities)
  const { quality, mobileQuality } = ctx.getPrefs().video
  const pref = isOnMobileData() ? mobileQuality : quality
  const resolved = choice ?? resolveQuality(pref, options)
  patchSession({
    qualityOptions: options,
    quality: resolved === 'auto' ? 'auto' : resolved.height,
  })
  if (resolved === 'auto') {
    ctx.driver.setLevel('auto')
    return {}
  }
  if (
    canSwitchSource &&
    resolved.sourceId !== undefined &&
    resolved.sourceId !== ctx.playing?.id
  )
    return { switchTo: resolved.sourceId }
  ctx.driver.setLevel(resolved.height)
  patchSession({ activeHeight: resolved.height })
  return {}
}

/**
 * Loads the skip segments and publishes them as chapters.
 *
 * @remarks
 * Runs after every source open (first load, failover, language, quality or
 * room-version switch), since each source has its own duration. A stale
 * answer never patches a newer source. The source's own segments win over
 * the fetched ones and survive a failed fetch.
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
  const fetched = await fetchSegments(
    payload.malId,
    payload.number,
    duration,
    signal
  ).catch(() => [])
  if (signal.aborted || ctx.playing !== source) return
  const segments = mergeSkipSegments(source?.skipTimes, fetched, duration)
  patchSession({ chapters: buildChapterCues(segments, duration) })
}
