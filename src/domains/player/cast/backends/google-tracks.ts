/**
 * Subtitle tracks of a Google Cast load request.
 *
 * @module domains/player/cast/backends/google-tracks
 * @remarks
 * Track ids are the 1-based position in the media's `textTracks`; the same
 * mapping turns the language the viewer picks into the ids the receiver
 * activates.
 */
import { TEXT_TRACK_CONTENT_TYPE } from '@player/cast/constants'
import type { ReceiverMedia } from '@player/cast/types'
import type { CastTextTrack } from '@player/types'
import type { CastGlobals } from './sdk-types'

/** Ids of the tracks to show: the one of `language`, none when off. */
export const activeIdsOf = (
  tracks: readonly CastTextTrack[] | undefined,
  language: string | null | undefined
): number[] => {
  const index = tracks?.findIndex((track) => track.language === language)
  return index === undefined || index < 0 ? [] : [index + 1]
}

/** SDK subtitle tracks of `media`, `undefined` when it has none. */
export const toSdkTracks = (globals: CastGlobals, media: ReceiverMedia) => {
  if (!media.textTracks?.length) return undefined
  const { Track, TrackType, TextTrackType } = globals.chrome.cast.media
  return media.textTracks.map((track, index) => {
    const sdkTrack = new Track(index + 1, TrackType.TEXT)
    sdkTrack.trackContentId = track.url
    sdkTrack.trackContentType = TEXT_TRACK_CONTENT_TYPE
    sdkTrack.subtype = TextTrackType.SUBTITLES
    sdkTrack.name = track.label
    sdkTrack.language = track.language
    return sdkTrack
  })
}
