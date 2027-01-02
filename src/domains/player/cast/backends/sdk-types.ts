/**
 * Minimal typings of the Google Cast Web Sender globals this module uses.
 *
 * @module domains/player/cast/backends/sdk-types
 * @remarks
 * The SDK ships no types and is loaded lazily, so only the members the
 * adapter touches are described.
 */

import type {
  LoadRequestLike,
  MediaInfoLike,
  Metadata,
  MusicMetadataLike,
  SdkMetadata,
  TvShowMetadataLike,
  TextTrackStyleLike,
  TrackLike,
} from './sdk-media-types'

export type { SdkMetadata, TextTrackStyleLike }

type Listener<E> = (event: E) => void

/** `chrome.cast.media.Media`: the media the receiver holds. */
interface MediaSessionLike {
  mediaSessionId?: number
  /** Why the receiver went idle; carries why it went idle. */
  idleReason?: string | null
  /** What was loaded; present on a session joined after a reload. */
  media?: { metadata?: Record<string, unknown> }
  editTracksInfo(
    request: unknown,
    onSuccess: () => void,
    onError: (error: unknown) => void
  ): void
}

/** A live Cast session. */
export interface CastSessionLike {
  getCastDevice(): { friendlyName?: string }
  /** `chrome.cast.media.Media` of the loaded item; carries why it went idle. */
  getMediaSession(): MediaSessionLike | null
  loadMedia(request: unknown): Promise<string | undefined>
  /** Sends a raw message on a cast namespace. */
  sendMessage(namespace: string, message: object): Promise<unknown>
  addMessageListener(
    namespace: string,
    listener: (namespace: string, data: string) => void
  ): void
  removeMessageListener(
    namespace: string,
    listener: (namespace: string, data: string) => void
  ): void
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
        EditTracksInfoRequest: new (
          activeTrackIds?: number[],
          textTrackStyle?: TextTrackStyleLike
        ) => unknown
        TextTrackStyle: new () => TextTrackStyleLike
        TextTrackEdgeType: {
          NONE: string
          OUTLINE: string
          DROP_SHADOW: string
        }
        TextTrackFontGenericFamily: {
          SANS_SERIF: string
          SERIF: string
          MONOSPACED_SANS_SERIF: string
        }
        HlsSegmentFormat: { TS: string }
        HlsVideoSegmentFormat: { MPEG2_TS: string }
        GenericMediaMetadata: new () => Metadata
        TvShowMediaMetadata: new () => TvShowMetadataLike
        MusicTrackMediaMetadata: new () => MusicMetadataLike
        MediaInfo: new (url: string, contentType: string) => MediaInfoLike
        LoadRequest: new (info: MediaInfoLike) => LoadRequestLike
      }
    }
  }
}
