/**
 * Engine contract implemented by each specialised media engine.
 *
 * @module domains/player/types/engine
 * @remarks
 * Temporal engines (episode, music, trailer) report position in seconds. The
 * paged manga engine reports the page index and uses the page count as
 * duration (`capabilities.temporal === false`).
 */
import type { CastMetadata, CastTvRef } from './cast-metadata'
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
  'idle' | 'loading' | 'ready' | 'playing' | 'paused' | 'ended' | 'error'

/** One subtitle track an engine can switch on. */
export interface CaptionTrack {
  languageCode: string
  label: string
  /** Machine-generated track. */
  isAuto: boolean
}

/** Subtitle tracks an engine offers and the one currently shown. */
export interface CaptionsState {
  tracks: CaptionTrack[]
  /** Language code of the active track; `undefined` when subtitles are off. */
  active?: string
}

/** Point-in-time view of an engine, read by the coordinator and the UI. */
export interface EngineSnapshot {
  position: number
  duration: number
  buffered: number
  status: EngineStatus
  /** Active vertical resolution, when the engine exposes quality levels. */
  qualityHeight?: number
  /** Playback speeds the engine offers, when it reports them. */
  rates?: number[]
  captions?: CaptionsState
  error?: string
}

/** Events an engine emits to its subscribers. */
export type EngineEvent =
  | { type: 'ready' }
  | { type: 'timeupdate' }
  /** Play, pause or buffering changed without a command (media keys, OS). */
  | { type: 'statuschange' }
  /** Speeds, quality or captions reported by the engine changed. */
  | { type: 'infochange' }
  | { type: 'ended' }
  /** The playing source is being replaced (language, server, version). */
  | { type: 'switching'; isSwitching: boolean }
  | { type: 'qualitychange'; height: number }
  | { type: 'error'; message: string; fatal: boolean }

/** Options accepted by {@link MediaEngine.load}. */
export interface EngineLoadOptions {
  startAt?: number
  signal: AbortSignal
}

/** One WebVTT subtitle track a cast receiver can show. */
export interface CastTextTrack {
  /** WebVTT file URL, relative or absolute. */
  url: string
  /** BCP 47 language tag, e.g. `es`. */
  language: string
  label: string
}

/** What a cast session needs to hand the playing media to a TV. */
export interface CastTarget {
  /** What the AniDev TV screen needs to describe an episode. */
  tv?: CastTvRef
  /** Element browser-driven sessions (Remote Playback, AirPlay) take over. */
  element?: HTMLMediaElement
  /** Stream URL as this page plays it, relative or absolute. */
  url: string
  /** Source format (`hls`, `mp4`...). */
  format: string
  title: string
  subtitle?: string
  artworkUrl?: string
  /** Typed metadata for the receiver UI; `artworkUrl` is the fallback. */
  metadata?: CastMetadata
  /** Current position in seconds. */
  position: number
  /** WebVTT subtitle tracks the receiver can show. */
  textTracks?: CastTextTrack[]
  /** Language of the subtitle track shown now; `undefined` when off. */
  activeTextLanguage?: string
  /**
   * Tells `listener` the language the viewer picks (`null` for none), also
   * when the track list changes, until the returned cleanup runs.
   */
  watchTextTrack?(listener: (language: string | null) => void): () => void
  /**
   * Tells `listener` the viewer picked another quality of the same source
   * (`url` already carries it), until the returned cleanup runs.
   */
  watchQuality?(listener: () => void): () => void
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
  /** Plays at `rate` for a moment; the chosen speed stays the same. */
  nudge?(rate: number): void
  getSnapshot(): EngineSnapshot
  subscribe(listener: (event: EngineEvent) => void): () => void
  preload?(item: I): Promise<void>
  /** Shows the subtitle track of `languageCode`, or hides them for `null`. */
  setCaptions?(languageCode: string | null): void
  fadeTo?(volume: number, durationMs: number): void
  /** The media a cast session would play; `undefined` when not castable. */
  castTarget?(): CastTarget | undefined
  attach(surface: HTMLElement): void
  destroy(): void
}
