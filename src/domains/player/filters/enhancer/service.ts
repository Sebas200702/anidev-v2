/**
 * Video enhancer: settings + backend + frame loop + frame-time monitor.
 *
 * @module domains/player/filters/enhancer/service
 */
import { createFrameLoop } from '@player/filters/frame-loop'
import { createFrameMonitor } from '@player/filters/frame-monitor'
import { computeOutputSize } from '@player/filters/output-size'
import { buildPasses } from '@player/filters/pipeline'
import { hasPicture, sourceSize } from '@player/filters/source'
import type { FilterSettings } from '@player/filters/types'
import type { VideoEnhancer, VideoEnhancerOptions } from './types'

export type { VideoEnhancer, VideoEnhancerOptions } from './types'

/** Creates an enhancer for one video element. */
export function createVideoEnhancer(
  options: VideoEnhancerOptions
): VideoEnhancer {
  const { video, backend } = options
  let settings: FilterSettings | null = null
  let suspended = false
  let active = false
  let generation = 0
  let failed = false
  let isWarm = false
  let isSkipped = false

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

  /** A render threw (lost context, device error): fall back to the video. */
  const fail = (error: unknown) => {
    if (failed) return
    failed = true
    generation += 1
    loop.stop()
    setActive(false)
    options.onError?.(error)
  }

  let monitor = monitorFor(false)
  const loop = createFrameLoop({
    clock: options.clock,
    now: options.now,
    render: () => {
      // Between two sources there is nothing to draw; `loadeddata` redraws.
      isSkipped = !hasPicture(video)
      if (isSkipped) return
      try {
        backend.render(video)
        return backend.settled?.().catch(fail)
      } catch (error) {
        fail(error)
      }
    },
    onFrame: (ms) => {
      if (isSkipped) return
      // The first frame after a change also pays for compiling the shaders.
      if (backend.settled && !isWarm) {
        isWarm = true
        return
      }
      monitor.record(ms)
      options.onFrameTime?.(ms)
    },
  })

  const apply = () => {
    if (failed) return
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
      isWarm = false
      loop.start()
      loop.renderNow()
      if (!failed) setActive(true)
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
