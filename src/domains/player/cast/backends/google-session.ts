/**
 * Adapter from the Cast Web Sender framework to `CastControl`.
 *
 * @module domains/player/cast/backends/google-session
 */
import type {
  CastControl,
  ReceiverMedia,
  RemoteSnapshot,
} from '@player/cast/types'
import { CONTENT_TYPES } from '@player/cast/constants'
import type { CastGlobals, RemotePlayerLike } from './sdk-types'

type Change = 'time' | 'status' | 'ended'

/** Seconds from the end within which an idle receiver counts as finished. */
const END_TOLERANCE = 2

const snapshotOf = (player: RemotePlayerLike): RemoteSnapshot => ({
  position: player.currentTime,
  duration: player.duration,
  isPlaying:
    player.playerState === 'PLAYING' || player.playerState === 'BUFFERING',
  hasEnded: false,
})

/** Builds the SDK load request for `media`. */
const toLoadRequest = (globals: CastGlobals, media: ReceiverMedia) => {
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
  const request = new api.LoadRequest(info)
  request.currentTime = media.startAt
  request.autoplay = true
  return request
}

/** Controls the current Cast session as a page-driven remote. */
export const createGoogleControl = (globals: CastGlobals): CastControl => {
  const { framework } = globals.cast
  const player = new framework.RemotePlayer()
  const controller = new framework.RemotePlayerController(player)
  const listeners = new Set<(change: Change) => void>()
  let last = snapshotOf(player)
  let sawPlaying = false
  const notify = (change: Change) => {
    for (const listener of listeners) listener(change)
  }
  const onChange = () => {
    const next = snapshotOf(player)
    sawPlaying ||= next.isPlaying
    const isFinished =
      sawPlaying &&
      player.playerState === 'IDLE' &&
      last.position >= last.duration - END_TOLERANCE
    if (next.position !== last.position) notify('time')
    if (next.isPlaying !== last.isPlaying) notify('status')
    last = next
    if (isFinished) {
      sawPlaying = false
      notify('ended')
    }
  }
  const change = framework.RemotePlayerEventType.ANY_CHANGE
  controller.addEventListener(change, onChange)
  const session = () => framework.CastContext.getInstance().getCurrentSession()
  return {
    play() {
      if (player.isPaused) controller.playOrPause()
    },
    pause() {
      if (!player.isPaused) controller.playOrPause()
    },
    seek(seconds) {
      player.currentTime = seconds
      controller.seek()
    },
    setVolume(volume) {
      player.volumeLevel = volume
      controller.setVolumeLevel()
    },
    getSnapshot: () => snapshotOf(player),
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    async load(media) {
      sawPlaying = false
      const error = await session()?.loadMedia(toLoadRequest(globals, media))
      if (error) throw new Error(`Cast load failed: ${error}`)
    },
    end() {
      controller.removeEventListener(change, onChange)
      listeners.clear()
      session()?.endSession(true)
    },
  }
}
