/**
 * Types for the YouTube trailer engine.
 *
 * @module domains/player/engines/youtube/types
 */

/** Anything that accepts `postMessage` (the iframe's window). */
export interface MessageTarget {
  postMessage(message: string, targetOrigin: string): void
}

/** The parts of a `MessageEvent` the engine reads. */
export interface InboundMessage {
  origin: string
  source: unknown
  data: unknown
}

/** The iframe, as the engine sees it. */
export interface FrameHandle {
  readonly contentWindow: MessageTarget | null
  onLoad(callback: () => void): void
  remove(): void
}

/** Everything the engine needs from the browser, injectable for tests. */
export interface YouTubeEnvironment {
  /** Our own origin, sent as the `origin` embed parameter. */
  origin: string
  createFrame(src: string, surface: HTMLElement): FrameHandle
  /** Subscribes to window messages; returns the unsubscribe function. */
  listen(handler: (message: InboundMessage) => void): () => void
}

/** Subset of YouTube's `info` payload the engine uses. */
export interface YouTubeInfo {
  currentTime?: number
  duration?: number
  playerState?: number
  playbackRate?: number
  volume?: number
  muted?: boolean
  videoLoadedFraction?: number
  availablePlaybackRates?: number[]
  /** Quality name such as `hd720`. */
  playbackQuality?: string
  captionTracks?: Array<{
    languageCode?: string
    displayName?: string
    kind?: string
  }>
}

/** Decoded inbound message. */
export type YouTubeMessage =
  | { type: 'ready' }
  | { type: 'info'; info: YouTubeInfo }
  | { type: 'error' }
