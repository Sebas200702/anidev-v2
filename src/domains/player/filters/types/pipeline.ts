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
  | 'anime4k-restore'
  | 'anime4k-restore-quality'
  | 'deband'
  | 'cas'
  | 'easu'
  | 'rcas'
  | 'anime4k-upscale'
  | 'anime4k-upscale-quality'
  | 'sharpen'

/** Resolution a pass renders at. */
export type PassScale = 'source' | 'output'

/** One concrete step of the pipeline. */
export interface Pass {
  id: PassId
  /** 0-1 strength, already resolved from the user level. */
  strength: number
  scale: PassScale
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
  /** Draws one frame of `source` through the configured passes. */
  render(source: FilterSource): void
  dispose(): void
}
