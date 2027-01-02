/**
 * The load request of something the TV opens by itself.
 *
 * @module domains/player/components/cast-tv/solo-request
 * @remarks
 * The same the sender builds with its SDK classes (`google-request`), in the
 * plain values the receiver reads.
 */
import { CONTENT_TYPES, TEXT_TRACK_CONTENT_TYPE } from '@player/cast/constants'
import type { ReceiverMedia } from '@player/cast/types'
import type { LoadRequest } from './sdk-types'

/** `cast.framework.messages.MetadataType`. */
const TV_SHOW = 2
const MUSIC_TRACK = 3

const metadataOf = ({ metadata, title, subtitle }: ReceiverMedia) => {
  const images = metadata?.images.map((url) => ({ url }))
  if (metadata?.kind === 'episode')
    return {
      metadataType: TV_SHOW,
      seriesTitle: metadata.seriesTitle,
      episode: metadata.episode,
      title: metadata.episodeTitle ?? title,
      subtitle: metadata.seriesTitle,
      images,
    }
  return {
    metadataType: MUSIC_TRACK,
    title,
    artist: subtitle,
    albumName: metadata?.kind === 'music' ? metadata.album : undefined,
    images,
  }
}

export const soloRequest = (
  media: ReceiverMedia,
  playbackRate = 1
): LoadRequest => {
  const tracks = media.textTracks?.map(({ url, label, language }, index) => ({
    trackId: index + 1,
    type: 'TEXT',
    subtype: 'SUBTITLES',
    trackContentId: url,
    trackContentType: TEXT_TRACK_CONTENT_TYPE,
    name: label,
    language,
  }))
  const shown = tracks?.find(
    ({ language }) => language === media.activeTextLanguage
  )
  return {
    autoplay: true,
    currentTime: media.startAt,
    playbackRate,
    activeTrackIds: shown ? [shown.trackId] : [],
    customData: { isSolo: true },
    media: {
      contentId: media.contentUrl,
      contentType: media.contentType,
      streamType: 'BUFFERED',
      // See `google-request`: the segments of every HLS source are MPEG-TS.
      ...(media.contentType === CONTENT_TYPES.hls && {
        hlsSegmentFormat: 'ts',
        hlsVideoSegmentFormat: 'mpeg2_ts',
      }),
      metadata: metadataOf(media),
      ...(tracks && { tracks }),
    },
  }
}
