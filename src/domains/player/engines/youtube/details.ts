/**
 * Speeds, quality and caption tracks reported by the embed.
 *
 * @module domains/player/engines/youtube/details
 * @remarks
 * Quality is information only (`setPlaybackQuality` is a no-op since 2019)
 * and the caption track list is not officially documented, so every field is
 * optional and a missing one simply means "not available".
 */
import type { CaptionTrack, EngineSnapshot } from '@player/types'
import { YOUTUBE_QUALITY_HEIGHTS } from './constants'
import type { YouTubeInfo } from './types'

const AUTO_KIND = 'asr'

const toTracks = (info: YouTubeInfo): CaptionTrack[] | undefined =>
  info.captionTracks?.flatMap((track) =>
    track.languageCode
      ? [
          {
            languageCode: track.languageCode,
            label: track.displayName ?? track.languageCode,
            isAuto: track.kind === AUTO_KIND,
          },
        ]
      : []
  )

const isSameList = (a: readonly unknown[] = [], b: readonly unknown[] = []) =>
  JSON.stringify(a) === JSON.stringify(b)

/**
 * Folds the detail fields of `info` into `previous`.
 *
 * @returns The patch to merge into the snapshot, or `undefined` when none of
 * the details changed.
 */
export const readDetails = (
  previous: EngineSnapshot,
  info: YouTubeInfo
): Partial<EngineSnapshot> | undefined => {
  const patch: Partial<EngineSnapshot> = {}
  const rates = info.availablePlaybackRates
  if (rates && !isSameList(rates, previous.rates)) patch.rates = rates
  const height = info.playbackQuality
    ? YOUTUBE_QUALITY_HEIGHTS[info.playbackQuality]
    : undefined
  if (height && height !== previous.qualityHeight) patch.qualityHeight = height
  const tracks = toTracks(info)
  if (tracks && !isSameList(tracks, previous.captions?.tracks))
    patch.captions = { ...previous.captions, tracks }
  return Object.keys(patch).length > 0 ? patch : undefined
}
