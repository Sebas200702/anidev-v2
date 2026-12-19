/**
 * Minimal typings of the Google Cast Web Sender globals this module uses.
 *
 * @module domains/player/cast/backends/sdk-types
 * @remarks
 * The SDK ships no types and is loaded lazily, so only the members the
 * adapter touches are described.
 */

type Listener<E> = (event: E) => void

/** A live Cast session. */
interface CastSessionLike {
  getCastDevice(): { friendlyName?: string }
  /** `chrome.cast.media.Media` of the loaded item; carries why it went idle. */
  getMediaSession(): { idleReason?: string | null } | null
  loadMedia(request: unknown): Promise<string | undefined>
  endSession(stopCasting: boolean): void
  /** Raw receiver messages of a namespace (read by the debug log only). */
  addMessageListener?(
    namespace: string,
    listener: (namespace: string, message: string) => void
  ): void
  removeMessageListener?(
    namespace: string,
    listener: (namespace: string, message: string) => void
  ): void
}

/** `cast.framework.CastContext`. */
interface CastContextLike {
  setOptions(options: Record<string, unknown>): void
  getCurrentSession(): CastSessionLike | null
  requestSession(): Promise<string | undefined>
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

interface MediaInfoLike {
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
        HlsSegmentFormat: { TS: string }
        HlsVideoSegmentFormat: { MPEG2_TS: string }
        GenericMediaMetadata: new () => Metadata
        MediaInfo: new (url: string, contentType: string) => MediaInfoLike
        LoadRequest: new (info: MediaInfoLike) => LoadRequestLike
      }
    }
  }
}
