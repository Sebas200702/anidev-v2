/**
 * Types of the video enhancement flow.
 *
 * @module domains/player/services/enhance/video-types
 */
import type {
  FilterBackend,
  FilterCapabilities,
  FilterSettings,
  FrameClock,
  VideoEnhancer,
  VideoEnhancerOptions,
} from '@player/filters'
import type { StoreApi } from 'zustand/vanilla'
import type { EnhanceRuntime } from './runtime'

/** Injection points of {@link createVideoEnhance}. */
export interface VideoEnhanceDeps {
  video: HTMLVideoElement
  /** Element the canvas is appended to, over the video. */
  host: Pick<HTMLElement, 'append'>
  clock: FrameClock
  container: () => { width: number; height: number }
  dpr: () => number
  /** Hides the plain video while the canvas shows the frames. */
  onActiveChange: (active: boolean) => void
  /** The pipeline turned itself off: the setting must follow. */
  onAutoDisable: () => void
  detect?: () => Promise<FilterCapabilities>
  loadBackend?: (kind: 'webgpu' | 'webgl2') => Promise<FilterBackend | null>
  createEnhancer?: (options: VideoEnhancerOptions) => VideoEnhancer
  runtime?: StoreApi<EnhanceRuntime>
  /** Extra enhancer options (clock tuning in tests). */
  enhancer?: Partial<VideoEnhancerOptions>
}

/** Controls returned by {@link createVideoEnhance}. */
export interface VideoEnhance {
  /** Applies the stored settings: enables, retunes or disables. */
  sync(settings: FilterSettings): Promise<void>
  /** Pauses the filters; the caller knows and reports the reason. */
  suspend(suspended: boolean): void
  dispose(): void
}
