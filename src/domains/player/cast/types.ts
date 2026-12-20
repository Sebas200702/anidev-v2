/**
 * Shared types of the casting module.
 *
 * @module domains/player/cast/types
 */
import type { CastTarget, CastTextTrack } from '@player/types'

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
  /** No castable media (other engine, nothing playing). */
  | { type: 'reset' }

/** Playback state of a remote session the page drives itself. */
export interface RemoteSnapshot {
  position: number
  duration: number
  isPlaying: boolean
  hasEnded: boolean
}

/** Commands and state of a session the page drives (Google Cast). */
export interface CastControl {
  play(): void
  pause(): void
  seek(seconds: number): void
  setVolume(volume: number): void
  getSnapshot(): RemoteSnapshot
  /** Notifies time, status and end changes of the receiver. */
  subscribe(listener: (change: 'time' | 'status' | 'ended') => void): () => void
  /** Plays other media in the same session (the queue advanced). */
  load(media: ReceiverMedia): Promise<void>
  /** Shows the subtitle track of `language` on the receiver (`null`: none). */
  setTextTrack(language: string | null): void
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
   *
   * @throws When this backend cannot play the media, so another one is tried
   */
  start(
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
  startAt: number
  /** WebVTT subtitles, with URLs on the receiver origin. */
  textTracks?: CastTextTrack[]
  /** Language of the subtitle track to show; `undefined` when off. */
  activeTextLanguage?: string
}
