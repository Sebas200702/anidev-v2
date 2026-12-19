/**
 * Types of the video enhancer.
 *
 * @module domains/player/filters/enhancer/types
 */
import type { FrameClock } from '@player/filters/frame-loop'
import type { FrameMonitorOptions } from '@player/filters/frame-monitor'
import type { FilterBackend, FilterSettings } from '@player/filters/types'

/** Options of `createVideoEnhancer`. */
export interface VideoEnhancerOptions {
  video: HTMLVideoElement
  backend: FilterBackend
  clock: FrameClock
  /** Current size of the box the canvas fills, in CSS pixels. */
  container: () => { width: number; height: number }
  dpr: () => number
  /** `true` when the canvas should be shown instead of the video. */
  onActiveChange?: (active: boolean) => void
  /** Fired when the filters could not start (shader files or GPU limits). */
  onError?: (error: unknown) => void
  /** Fired when the user-allowed auto-disable turned the pipeline off. */
  onAutoDisable?: () => void
  onSlow?: (averageMs: number) => void
  /** Receives every render time, for the optional frame-time overlay. */
  onFrameTime?: (renderMs: number) => void
  frameIntervalMs?: number
  monitor?: Pick<FrameMonitorOptions, 'window' | 'slowWindows'>
  now?: () => number
}

/** Controls returned by `createVideoEnhancer`. */
export interface VideoEnhancer {
  /** Applies resolved settings; an empty pass list turns the canvas off. */
  update(settings: FilterSettings): void
  /** Pauses the filters (Cast / Remote Playback) without losing settings. */
  suspend(suspended: boolean): void
  dispose(): void
}
