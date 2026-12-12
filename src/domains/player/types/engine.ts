/**
 * Engine contract implemented by each specialised media engine.
 *
 * @module domains/player/types/engine
 * @remarks
 * Temporal engines (episode, music, trailer) report position in seconds. The
 * paged manga engine reports the page index and uses the page count as
 * duration (`capabilities.temporal === false`).
 */
import type { MediaItem, MediaKind } from './media-item'

/** Optional features an engine supports; the UI hides what is missing. */
export interface EngineCapabilities {
  seek: boolean
  rate: boolean
  quality: boolean
  captions: boolean
  audioTracks: boolean
  pip: boolean
  cast: boolean
  crossfade: boolean
  /** `false` for paged engines whose position is a page index. */
  temporal: boolean
}

/** Lifecycle status reported by an engine. */
export type EngineStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'playing'
  | 'paused'
  | 'ended'
  | 'error'

/** Point-in-time view of an engine, read by the coordinator and the UI. */
export interface EngineSnapshot {
  position: number
  duration: number
  buffered: number
  status: EngineStatus
  /** Active vertical resolution, when the engine exposes quality levels. */
  qualityHeight?: number
  error?: string
}

/** Events an engine emits to its subscribers. */
export type EngineEvent =
  | { type: 'ready' }
  | { type: 'timeupdate' }
  /** Play, pause or buffering changed without a command (media keys, OS). */
  | { type: 'statuschange' }
  | { type: 'ended' }
  | { type: 'qualitychange'; height: number }
  | { type: 'error'; message: string; fatal: boolean }

/** Options accepted by {@link MediaEngine.load}. */
export interface EngineLoadOptions {
  startAt?: number
  signal: AbortSignal
}

/**
 * Generic contract every engine satisfies.
 *
 * @typeParam I - The item kind this engine plays.
 */
export interface MediaEngine<I extends MediaItem = MediaItem> {
  readonly kind: MediaKind
  readonly capabilities: EngineCapabilities
  load(item: I, options: EngineLoadOptions): Promise<void>
  play(): Promise<void>
  pause(): void
  seek(seconds: number): void
  setVolume(volume: number): void
  setRate(rate: number): void
  getSnapshot(): EngineSnapshot
  subscribe(listener: (event: EngineEvent) => void): () => void
  preload?(item: I): Promise<void>
  fadeTo?(volume: number, durationMs: number): void
  attach(surface: HTMLElement): void
  destroy(): void
}
