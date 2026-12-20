/**
 * Load request the Google Cast receiver is asked to play.
 *
 * @module domains/player/cast/backends/google-request
 */
import { CONTENT_TYPES } from '@player/cast/constants'
import type { ReceiverMedia } from '@player/cast/types'
import { toSdkTextStyle } from './google-text-style'
import { activeIdsOf, toSdkTracks } from './google-tracks'
import type { CastGlobals } from './sdk-types'

/** Builds the SDK load request for `media`. */
export const toLoadRequest = (globals: CastGlobals, media: ReceiverMedia) => {
  const { media: api, Image } = globals.chrome.cast
  const info = new api.MediaInfo(media.contentUrl, media.contentType)
  info.streamType = api.StreamType.BUFFERED
  // Every HLS source muxes its segments (alternate audio renditions
  // included) in MPEG-TS. Unset, the receiver reads the audio renditions as
  // packed AAC, cannot demux them and goes idle before playing a segment.
  if (media.contentType === CONTENT_TYPES.hls) {
    info.hlsSegmentFormat = api.HlsSegmentFormat.TS
    info.hlsVideoSegmentFormat = api.HlsVideoSegmentFormat.MPEG2_TS
  }
  info.metadata = new api.GenericMediaMetadata()
  info.metadata.title = media.title
  info.metadata.subtitle = media.subtitle
  if (media.artworkUrl) info.metadata.images = [new Image(media.artworkUrl)]
  info.tracks = toSdkTracks(globals, media)
  if (media.textStyle)
    info.textTrackStyle = toSdkTextStyle(globals, media.textStyle)
  const request = new api.LoadRequest(info)
  if (info.tracks)
    request.activeTrackIds = activeIdsOf(
      media.textTracks,
      media.activeTextLanguage
    )
  if (media.playbackRate !== undefined)
    request.playbackRate = media.playbackRate
  request.currentTime = media.startAt
  request.autoplay = true
  return request
}
