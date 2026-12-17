/**
 * Pass list, capability and backend types of the enhancement pipeline.
 *
 * @module domains/player/filters/types/pipeline
 */
import type { UpscalerId } from './settings'

/** Identifier of one shader pass. */
export type PassId =
  | 'deblock'
  | 'denoise'
  | 'temporal-denoise'
  | 'anime4k-restore-s'
  | 'anime4k-restore-m'
  | 'anime4k-restore-soft-s'
  | 'anime4k-restore-soft-m'
  | 'deband'
  | 'cas'
  | 'easu'
  | 'rcas'
  | 'anime4k-upscale-s'
  | 'anime4k-upscale-m'
  | 'line-smooth'
  | 'fit'
  | 'sharpen'

/**
 * Resolution a pass renders at: the source, twice or four times the source (the
 * Anime4K x2 stages) or the output canvas.
 */
export type PassScale = 'source' | 'double' | 'quad' | 'output'

/** One concrete step of the pipeline. */
export interface Pass {
  id: PassId
  /** 0-1 strength, already resolved from the user level. */
  strength: number
  scale: PassScale
  /** Runs only for sources up to `SD_MAX_HEIGHT`. */
  sdOnly?: boolean
}

/** Which GPU API powers the pipeline; never shown to users. */
export type BackendKind = 'webgpu' | 'webgl2'

/** Why an option is not available; mapped to Spanish copy in constants. */
export type UnavailableReason =
  | 'unsupported-device'
  | 'experimental'
  | 'coming-soon'
  | 'remote-playback'

/** Availability of one option. */
export interface OptionAvailability {
  available: boolean
  reason?: UnavailableReason
}

/** Result of capability detection. */
export interface FilterCapabilities {
  /** Backend to use, or `null` when the device cannot run the pipeline. */
  backend: BackendKind | null
  upscalers: Record<UpscalerId, OptionAvailability>
  /** Cleanup, deband and sharpen passes. */
  cleanup: OptionAvailability
  temporalDenoise: OptionAvailability
}

/** Pixel size of the output canvas. */
export interface OutputSize {
  width: number
  height: number
}

/** Frame source for the pipeline. */
export type FilterSource = HTMLVideoElement | HTMLImageElement | ImageBitmap

/** GPU backend; both implementations satisfy it. */
export interface FilterBackend {
  readonly kind: BackendKind
  readonly canvas: HTMLCanvasElement
  /** Rebuilds GPU resources for a pass list and output size. */
  configure(passes: readonly Pass[], size: OutputSize): void
  /**
   * Fetches what a pass list needs before `configure` (lazy shader files);
   * absent when the backend has nothing to load.
   */
  prepare?(passes: readonly Pass[]): Promise<void>
  /** Draws one frame of `source` through the configured passes. */
  render(source: FilterSource): void
  /** Resolves when the GPU has finished the frames drawn so far. */
  settled?(): Promise<void>
  dispose(): void
}
