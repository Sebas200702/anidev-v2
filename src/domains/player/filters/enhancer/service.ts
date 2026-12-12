/**
 * Video enhancer: settings + backend + frame loop + frame-time monitor.
 *
 * @module domains/player/filters/enhancer/service
 */
import { createFrameLoop, type FrameClock } from '../frame-loop'
import { createFrameMonitor, type FrameMonitorOptions } from '../frame-monitor'
import { computeOutputSize } from '../output-size'
import { buildPasses } from '../pipeline'
import { sourceSize } from '../source'
import type { FilterBackend, FilterSettings } from '../types'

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

/** Creates an enhancer for one video element. */
export function createVideoEnhancer(
  options: VideoEnhancerOptions
): VideoEnhancer {
  const { video, backend } = options
  let settings: FilterSettings | null = null
  let suspended = false
  let active = false
  let generation = 0

  const setActive = (next: boolean) => {
    if (next === active) return
    active = next
    options.onActiveChange?.(next)
  }

  const monitorFor = (allowDisable: boolean) =>
    createFrameMonitor({
      ...options.monitor,
      intervalMs: options.frameIntervalMs,
      autoDisable: allowDisable,
      onSlow: options.onSlow,
      onDisable: () => {
        loop.stop()
        setActive(false)
        options.onAutoDisable?.()
      },
    })

  let monitor = monitorFor(false)
  const loop = createFrameLoop({
    clock: options.clock,
    now: options.now,
    render: () => backend.render(video),
    onFrame: (ms) => {
      monitor.record(ms)
      options.onFrameTime?.(ms)
    },
  })

  const apply = () => {
    generation += 1
    const passes = settings ? buildPasses(settings) : []
    if (!settings || suspended || passes.length === 0) {
      loop.stop()
      setActive(false)
      return
    }
    const current = settings
    const start = () => {
      const upscale = passes.some((pass) => pass.scale !== 'source')
      backend.configure(
        passes,
        computeOutputSize({
          source: sourceSize(video),
          container: options.container(),
          dpr: options.dpr(),
          output: current.output,
          upscale,
        })
      )
      monitor = monitorFor(current.autoDisable)
      loop.start()
      loop.renderNow()
      setActive(true)
    }
    if (!backend.prepare) return start()
    const ticket = generation
    backend
      .prepare(passes)
      .then(() => {
        if (ticket === generation) start()
      })
      .catch((error) => {
        if (ticket !== generation) return
        loop.stop()
        setActive(false)
        options.onError?.(error)
      })
  }

  return {
    update(next) {
      settings = next
      apply()
    },
    suspend(next) {
      suspended = next
      apply()
    },
    dispose() {
      loop.stop()
      setActive(false)
      backend.dispose()
    },
  }
}
