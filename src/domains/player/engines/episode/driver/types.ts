/**
 * Minimal hls.js surface the driver uses, so tests can fake it.
 *
 * @module domains/player/engines/episode/driver/types
 */

/** One manifest level. */
interface HlsLevelLike {
  height?: number
}

/** The hls.js instance members in use. */
export interface HlsInstanceLike {
  /** Alternate audio renditions; absent in fakes and muxed manifests. */
  audioTracks?: ReadonlyArray<{
    lang?: string
    name?: string
    default?: boolean
  }>
  /** Index of the playing audio rendition. */
  audioTrack?: number
  levels: ReadonlyArray<HlsLevelLike>
  currentLevel: number
  loadSource(url: string): void
  attachMedia(media: HTMLMediaElement): void
  startLoad(startPosition?: number): void
  recoverMediaError(): void
  destroy(): void
  on(event: string, handler: (...args: never[]) => void): void
}

/** The hls.js constructor and statics in use. */
export interface HlsConstructorLike {
  isSupported(): boolean
  Events: {
    MANIFEST_PARSED: string
    LEVEL_SWITCHED: string
    ERROR: string
    AUDIO_TRACKS_UPDATED?: string
  }
  ErrorTypes: { MEDIA_ERROR: string; NETWORK_ERROR?: string }
  new (config?: Record<string, unknown>): HlsInstanceLike
}

/** What a loaded source reports. */
export interface AttachResult {
  /** Level heights of the manifest, empty for native and direct files. */
  heights: number[]
}

/** Options of {@link SourceDriver.attach}. */
export interface AttachOptions {
  startAt: number
  signal: AbortSignal
  /** Fatal failure after the source was ready (expired link, dead server). */
  onFatal: () => void
  /** The playing level changed; `height` is 0 when unknown. */
  onLevel: (height: number) => void
}

/** Plays one source on the engine's video element. */
export interface SourceDriver {
  attach(
    source: { url: string; format: string },
    options: AttachOptions
  ): Promise<AttachResult>
  /** Pins the level with this height; `'auto'` returns to adaptive bitrate. */
  setLevel(height: number | 'auto'): void
  destroy(): void
}
