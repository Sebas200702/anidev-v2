/**
 * Shared types of the casting module.
 *
 * @module domains/player/cast/types
 */
import type {
  CastMetadata,
  CastTarget,
  CastTextTrack,
  CastTvRef,
} from '@player/types'

/** The three ways to send playback to a TV. */
export type CastBackendId = 'remote' | 'airplay' | 'google'

/** Whether a backend can reach a target; `unknown` until its SDK is asked. */
export type Availability = 'yes' | 'no' | 'unknown'

/** Connection of the current cast session. */
interface CastSessionState {
  backend: CastBackendId
  status: 'connecting' | 'connected'
  /** Friendly name of the TV, when the backend reports one. */
  device?: string
  /** The receiver could not play the media it was given. */
  hasError?: boolean
}

/** Everything the availability machine tracks. */
export interface CastState {
  availability: Record<CastBackendId, Availability>
  session?: CastSessionState
}

/** What the cast button shows. */
export type CastPhase = 'unavailable' | 'available' | 'connecting' | 'connected'

/** Events the availability machine reduces. */
export type CastEvent =
  | { type: 'availability'; backend: CastBackendId; value: Availability }
  | { type: 'connecting'; backend: CastBackendId }
  | { type: 'connected'; backend: CastBackendId; device?: string }
  | { type: 'disconnected' }
  /** The receiver failed (`true`) or recovered (`false`) playing the media. */
  | { type: 'playback-failed'; value: boolean }
  /** No castable media (other engine, nothing playing). */
  | { type: 'reset' }

/**
 * Subtitle style as a receiver understands it (Cast `TextTrackStyle` fields
 * in plain values): colors are `#RRGGBBAA`, the font a generic family.
 */
export interface CastTextStyle {
  /** Font scaling factor, 1 is the receiver default. */
  fontScale: number
  foregroundColor: string
  backgroundColor: string
  edgeType: 'none' | 'outline' | 'dropShadow'
  /** Edge color; absent when there is no edge. */
  edgeColor?: string
  fontFamily: 'sans-serif' | 'serif' | 'monospace'
}

/** Playback state of a remote session the page drives itself. */
export interface RemoteSnapshot {
  position: number
  duration: number
  isPlaying: boolean
  /** Paused on purpose, unlike a receiver that loads or went idle. */
  isPaused?: boolean
  hasEnded: boolean
  /** The receiver went idle because it could not play the media. */
  hasFailed?: boolean
}

/** What a page-driven control reports; `error` is a receiver failure. */
export type CastChange = 'time' | 'status' | 'ended' | 'error'

/** Commands and state of a session the page drives (Google Cast). */
export interface CastControl {
  play(): void
  pause(): void
  seek(seconds: number): void
  setVolume(volume: number): void
  getSnapshot(): RemoteSnapshot
  /** Notifies time, status, end and error changes of the receiver. */
  subscribe(listener: (change: CastChange) => void): () => void
  /** Plays other media in the same session (the queue advanced). */
  load(media: ReceiverMedia): Promise<void>
  attach?(media: ReceiverMedia): void
  /** Shows the subtitle track of `language` on the receiver (`null`: none). */
  setTextTrack(language: string | null): void
  /** Plays the current media at `rate` (1 is normal speed). */
  setRate(rate: number): void
  /** Draws the receiver subtitles with `style`. */
  setTextStyle(style: CastTextStyle): void
  hold?(isOn: boolean): void // loading screen while a source opens
  end(): void
}

/** What a backend reports back to the controller. */
export interface BackendHooks {
  onAvailability(value: Availability): void
  onConnecting(): void
  onConnected(device?: string): void
  onDisconnected(): void
}

/** One way of reaching a TV. */
export interface CastBackend {
  readonly id: CastBackendId
  /** Watches availability and connection of `target`; returns the cleanup. */
  watch(target: CastTarget, hooks: BackendHooks): () => void
  /**
   * Opens the device picker. Resolves a control when the page must drive the
   * session itself, `undefined` when the browser does (or the user cancelled).
   * @throws When this backend cannot play the media, so another one is tried
   */
  start(
    target: CastTarget,
    hooks: BackendHooks
  ): Promise<CastControl | undefined>
  resume?(
    target: CastTarget,
    hooks: BackendHooks
  ): Promise<CastControl | undefined>
}

/** Media the receiver is asked to play; URLs are absolute. */
export interface ReceiverMedia {
  contentUrl: string
  contentType: string
  title: string
  subtitle?: string
  artworkUrl?: string
  /** Typed metadata with image URLs on the receiver origin. */
  metadata?: CastMetadata
  startAt: number
  /** Load without playing: the TV was paused when the stream changed. */
  isPaused?: boolean
  tv?: CastTvRef
  /** WebVTT subtitles, with URLs on the receiver origin. */
  textTracks?: CastTextTrack[]
  /** Language of the subtitle track to show; `undefined` when off. */
  activeTextLanguage?: string
  /** Speed to start at; `undefined` is normal speed. */
  playbackRate?: number
  /** Style of the subtitles; `undefined` leaves the receiver default. */
  textStyle?: CastTextStyle
}
