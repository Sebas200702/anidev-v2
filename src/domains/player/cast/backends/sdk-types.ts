/**
 * Minimal typings of the Google Cast Web Sender globals this module uses.
 *
 * @module domains/player/cast/backends/sdk-types
 * @remarks
 * The SDK ships no types and is loaded lazily, so only the members the
 * adapter touches are described.
 */

type Listener<E> = (event: E) => void

/** `chrome.cast.media.Media`: the media the receiver holds. */
interface MediaSessionLike {
  /** Why the receiver went idle; carries why it went idle. */
  idleReason?: string | null
  editTracksInfo(
    request: unknown,
    onSuccess: () => void,
    onError: (error: unknown) => void
  ): void
}

/** A live Cast session. */
interface CastSessionLike {
  getCastDevice(): { friendlyName?: string }
  /** `chrome.cast.media.Media` of the loaded item; carries why it went idle. */
  getMediaSession(): MediaSessionLike | null
  loadMedia(request: unknown): Promise<string | undefined>
  endSession(stopCasting: boolean): void
}

/** `cast.framework.CastContext`. */
interface CastContextLike {
  setOptions(options: Record<string, unknown>): void
  getCurrentSession(): CastSessionLike | null
  /** Resolves once connected; rejects with an error code (`cancel`...). */
  requestSession(): Promise<unknown>
  addEventListener(
    type: string,
    listener: Listener<{ castState?: string }>
  ): void
  removeEventListener(
    type: string,
    listener: Listener<{ castState?: string }>
  ): void
}

/** `cast.framework.RemotePlayer`. */
export interface RemotePlayerLike {
  currentTime: number
  duration: number
  isPaused: boolean
  playerState: string | null
  volumeLevel: number
}

/** `cast.framework.RemotePlayerController`. */
interface RemotePlayerControllerLike {
  addEventListener(type: string, listener: () => void): void
  removeEventListener(type: string, listener: () => void): void
  playOrPause(): void
  seek(): void
  setVolumeLevel(): void
}

interface Metadata {
  title?: string
  subtitle?: string
  images?: unknown[]
}

/** `chrome.cast.media.Track`. */
export interface TrackLike {
  trackContentId?: string
  trackContentType?: string
  subtype?: string
  name?: string
  language?: string
}

interface MediaInfoLike {
  tracks?: TrackLike[]
  streamType?: string
  metadata?: Metadata
  /** Container of HLS audio segments; the receiver assumes packed AAC. */
  hlsSegmentFormat?: string
  /** Container of HLS video segments. */
  hlsVideoSegmentFormat?: string
}

interface LoadRequestLike {
  currentTime?: number
  autoplay?: boolean
  activeTrackIds?: number[]
}

/** The two globals the SDK defines. */
export interface CastGlobals {
  cast: {
    framework: {
      CastContext: { getInstance(): CastContextLike }
      RemotePlayer: new () => RemotePlayerLike
      RemotePlayerController: new (
        player: RemotePlayerLike
      ) => RemotePlayerControllerLike
      CastContextEventType: { CAST_STATE_CHANGED: string }
      CastState: { NO_DEVICES_AVAILABLE: string; NOT_CONNECTED: string }
      RemotePlayerEventType: { ANY_CHANGE: string }
    }
  }
  chrome: {
    cast: {
      AutoJoinPolicy: { ORIGIN_SCOPED: string }
      Image: new (url: string) => unknown
      media: {
        StreamType: { BUFFERED: string }
        TrackType: { TEXT: string }
        TextTrackType: { SUBTITLES: string }
        Track: new (trackId: number, type: string) => TrackLike
        EditTracksInfoRequest: new (activeTrackIds: number[]) => unknown
        HlsSegmentFormat: { TS: string }
        HlsVideoSegmentFormat: { MPEG2_TS: string }
        GenericMediaMetadata: new () => Metadata
        MediaInfo: new (url: string, contentType: string) => MediaInfoLike
        LoadRequest: new (info: MediaInfoLike) => LoadRequestLike
      }
    }
  }
}
