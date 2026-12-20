/**
 * Playback rate and subtitle style of a Google Cast session.
 *
 * @module domains/player/cast/backends/google-settings
 * @remarks
 * A load carries both (see `google-request`); this unit changes them while
 * the media plays. The Web Sender has no rate method on `Media`, so the media
 * namespace's `SET_PLAYBACK_RATE` goes out as a message; when the channel
 * refuses it the media reloads at the same position with
 * `LoadRequest.playbackRate`. Nothing is sent while no media is loaded; a
 * change made while a load is pending is sent once it settles.
 */
import type { CastTextStyle, ReceiverMedia } from '@player/cast/types'
import type { CastGlobals, CastSessionLike } from './sdk-types'
import { toSdkTextStyle } from './google-text-style'

/** Namespace of the receiver media commands. */
const MEDIA_NAMESPACE = 'urn:x-cast:com.google.cast.media'

const noop = () => undefined

/** What the settings need from the session that owns them. */
export interface ReceiverSettingsHost {
  globals: CastGlobals
  session(): CastSessionLike | null
  /** `true` while a load request is pending. */
  isLoading(): boolean
  /** Loads `media` again in the same session. */
  reload(media: ReceiverMedia): Promise<void>
  /** Position the receiver is at, in seconds. */
  position(): number
}

/** Creates the rate and style control of one session. */
export const createReceiverSettings = (host: ReceiverSettingsHost) => {
  let media: ReceiverMedia | undefined
  /** Speed the receiver plays at, as far as this page knows. */
  let appliedRate = 1
  let pending: { rate?: number; style?: CastTextStyle } = {}
  let requestId = 0

  const setRate = (rate: number) => {
    if (host.isLoading()) {
      pending.rate = rate
      return
    }
    const mediaSession = host.session()?.getMediaSession()
    if (!mediaSession || rate === appliedRate) return
    appliedRate = rate
    requestId += 1
    host
      .session()
      ?.sendMessage(MEDIA_NAMESPACE, {
        type: 'SET_PLAYBACK_RATE',
        requestId,
        mediaSessionId: mediaSession.mediaSessionId,
        playbackRate: rate,
      })
      .catch(() => {
        if (media)
          void host.reload({
            ...media,
            startAt: host.position(),
            playbackRate: rate,
          })
      })
  }

  const setTextStyle = (style: CastTextStyle) => {
    if (media) media = { ...media, textStyle: style }
    if (host.isLoading()) {
      pending.style = style
      return
    }
    const request = new host.globals.chrome.cast.media.EditTracksInfoRequest(
      undefined,
      toSdkTextStyle(host.globals, style)
    )
    host.session()?.getMediaSession()?.editTracksInfo(request, noop, noop)
  }

  return {
    setRate,
    setTextStyle,
    /**
     * A load of `loaded` is about to start.
     *
     * @returns The media to send: a rate or style chosen while the previous
     * load was pending wins over the one `loaded` was built with.
     */
    onLoad(loaded: ReceiverMedia): ReceiverMedia {
      media = {
        ...loaded,
        ...(pending.rate !== undefined && { playbackRate: pending.rate }),
        ...(pending.style && { textStyle: pending.style }),
      }
      appliedRate = media.playbackRate ?? 1
      pending = {}
      return media
    },
    /** The load settled: sends what changed while it was pending. */
    flush() {
      const { rate, style } = pending
      pending = {}
      if (rate !== undefined) setRate(rate)
      if (style) setTextStyle(style)
    },
  }
}
