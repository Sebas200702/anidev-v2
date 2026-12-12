/**
 * Enable, suspend and disable flow of the video enhancement.
 *
 * @module domains/player/services/enhance/video
 * @remarks
 * Owns one enhancer for one `<video>`: it checks the device, loads the
 * graphics backend only when a filter is on, puts the canvas next to the
 * video and tears everything down when the viewer turns it off. The plain
 * video keeps playing underneath, so Picture in Picture, Cast and subtitles
 * keep working on it.
 */
import {
  createBackend,
  createVideoEnhancer,
  type FilterBackend,
  type FilterCapabilities,
  type FilterSettings,
  type FrameClock,
  resolveSettings,
  type VideoEnhancer,
  type VideoEnhancerOptions,
} from '@player/filters'
import type { StoreApi } from 'zustand/vanilla'
import { FRAME_TIME_SAMPLES } from './constants'
import { type EnhanceRuntime, enhanceStore, loadCapabilities } from './runtime'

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
  /** Pauses the filters while the video plays on another screen. */
  suspend(suspended: boolean): void
  dispose(): void
}

/** Creates the flow for one video element. */
export function createVideoEnhance(deps: VideoEnhanceDeps): VideoEnhance {
  const runtime = deps.runtime ?? enhanceStore
  const detect = deps.detect ?? (() => loadCapabilities())
  const loadBackend =
    deps.loadBackend ?? ((kind: 'webgpu' | 'webgl2') => createBackend(kind))
  const makeEnhancer = deps.createEnhancer ?? createVideoEnhancer
  let enhancer: VideoEnhancer | undefined
  let canvas: HTMLCanvasElement | undefined
  let showFrameTime = false
  let ticket = 0
  let samples: number[] = []

  const teardown = () => {
    enhancer?.dispose()
    canvas?.remove()
    enhancer = undefined
    canvas = undefined
    samples = []
    deps.onActiveChange(false)
    runtime.setState({ isActive: false, frameMs: null })
  }

  const onFrameTime = (ms: number) => {
    if (!showFrameTime) return
    samples.push(ms)
    if (samples.length < FRAME_TIME_SAMPLES) return
    const frameMs = samples.reduce((a, b) => a + b, 0) / samples.length
    samples = []
    runtime.setState({
      frameMs,
      droppedFrames:
        deps.video.getVideoPlaybackQuality?.().droppedVideoFrames ?? 0,
    })
  }

  const build = async (caps: FilterCapabilities, mine: number) => {
    if (!caps.backend) return
    const backend = await loadBackend(caps.backend)
    if (mine !== ticket) return void backend?.dispose()
    if (!backend) return runtime.setState({ notice: 'failed' })
    canvas = backend.canvas
    canvas.className = 'absolute inset-0 size-full object-contain'
    deps.host.append(canvas)
    enhancer = makeEnhancer({
      video: deps.video,
      backend,
      clock: deps.clock,
      container: deps.container,
      dpr: deps.dpr,
      onActiveChange: (active) => {
        deps.onActiveChange(active)
        runtime.setState({ isActive: active })
      },
      onError: () => {
        teardown()
        runtime.setState({ notice: 'failed' })
      },
      onSlow: () => runtime.setState({ notice: 'slow' }),
      onAutoDisable: () => {
        runtime.setState({ notice: 'auto-disabled' })
        deps.onAutoDisable()
      },
      onFrameTime,
      ...deps.enhancer,
    })
    enhancer.suspend(runtime.getState().isRemote)
  }

  return {
    async sync(settings) {
      ticket += 1
      const mine = ticket
      showFrameTime = settings.showFrameTime
      if (!settings.enabled) {
        runtime.setState({ notice: null })
        return teardown()
      }
      const caps = await detect()
      if (mine !== ticket) return
      const resolved = resolveSettings(settings, caps)
      if (!resolved.enabled) return teardown()
      if (!enhancer) await build(caps, mine)
      if (mine === ticket) enhancer?.update(resolved)
    },
    suspend(suspended) {
      runtime.setState({ isRemote: suspended })
      enhancer?.suspend(suspended)
    },
    dispose() {
      ticket += 1
      teardown()
    },
  }
}
