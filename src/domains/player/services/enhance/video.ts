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
  type FilterCapabilities,
  type FilterSettings,
  resolveSettings,
  type VideoEnhancer,
} from '@player/filters'
import { createPictureGate } from './picture-gate'
import { enhanceStore, loadCapabilities } from './runtime'
import { createStatsMeter } from './stats'
import type { VideoEnhance, VideoEnhanceDeps } from './video-types'

export type { VideoEnhance, VideoEnhanceDeps } from './video-types'

/** Creates the flow for one video element. */
export function createVideoEnhance(deps: VideoEnhanceDeps): VideoEnhance {
  const runtime = deps.runtime ?? enhanceStore
  const detect = deps.detect ?? (() => loadCapabilities())
  const loadBackend =
    deps.loadBackend ?? ((kind: 'webgpu' | 'webgl2') => createBackend(kind))
  const makeEnhancer = deps.createEnhancer ?? createVideoEnhancer
  let enhancer: VideoEnhancer | undefined
  let canvas: HTMLCanvasElement | undefined
  let ticket = 0
  let resolvedSettings: FilterSettings | undefined

  const gate = createPictureGate({
    video: deps.video,
    canvas: () => canvas,
    onChange: (next) => {
      deps.onActiveChange(next)
      runtime.setState({ isActive: next })
    },
    onPicture: () => {
      if (resolvedSettings) enhancer?.update(resolvedSettings)
    },
  })

  const meter = createStatsMeter({
    video: deps.video,
    canvas: () => canvas,
    onStats: (stats) => runtime.setState({ stats }),
  })

  const teardown = () => {
    meter.stop()
    gate.watch(false)
    enhancer?.dispose()
    canvas?.remove()
    enhancer = undefined
    canvas = undefined
    gate.reset()
    resolvedSettings = undefined
    deps.onActiveChange(false)
    runtime.setState({ isActive: false, stats: null })
  }

  const showStats = (isShown: boolean) => {
    if (isShown) return meter.start()
    meter.stop()
    runtime.setState({ stats: null })
  }

  const build = async (caps: FilterCapabilities, mine: number) => {
    if (!caps.backend) return
    const backend = await loadBackend(caps.backend)
    if (mine !== ticket) {
      backend?.dispose()
      return
    }
    if (!backend) return runtime.setState({ notice: 'failed' })
    canvas = backend.canvas
    // Opaque like the video: letterbox bars must not show the poster behind.
    canvas.className = 'absolute inset-0 size-full bg-black object-contain'
    canvas.hidden = true
    deps.host.append(canvas)
    enhancer = makeEnhancer({
      video: deps.video,
      backend,
      clock: deps.clock,
      container: deps.container,
      dpr: deps.dpr,
      onActiveChange: (active) => {
        gate.setEngaged(active)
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
      onFrameTime: meter.record,
      ...deps.enhancer,
    })
    gate.watch(true)
    enhancer.suspend(runtime.getState().isRemote)
  }

  return {
    async sync(settings) {
      ticket += 1
      const mine = ticket
      if (!settings.enabled) {
        runtime.setState({ notice: null })
        return teardown()
      }
      const caps = await detect()
      if (mine !== ticket) return
      const resolved = resolveSettings(settings, caps)
      if (!resolved.enabled) return teardown()
      if (!enhancer) {
        // A new try (other episode, other source) drops the old failure.
        if (runtime.getState().notice === 'failed')
          runtime.setState({ notice: null })
        await build(caps, mine)
      }
      resolvedSettings = resolved
      if (mine !== ticket || !enhancer) return
      enhancer.update(resolved)
      showStats(resolved.showFrameTime)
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
