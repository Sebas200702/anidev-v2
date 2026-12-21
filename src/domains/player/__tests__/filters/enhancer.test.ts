import { describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_FILTER_SETTINGS,
  UPSCALER_TUNING,
} from '@player/filters/constants'
import { createVideoEnhancer } from '@player/filters/enhancer'
import type {
  FilterBackend,
  FilterSettings,
  OutputSize,
  Pass,
} from '@player/filters/types'
import { FakeVideoClock } from '@player/__tests__/helpers/frame-clock'

/** Settings as the UI builds them: an upscaler brings its stages. */
const on = (patch: Partial<FilterSettings>): FilterSettings => ({
  ...DEFAULT_FILTER_SETTINGS,
  enabled: true,
  ...UPSCALER_TUNING[patch.upscaler ?? 'off'],
  ...patch,
})

function setup(settings: FilterSettings, options = {}) {
  const calls: {
    configured: [readonly Pass[], OutputSize][]
    renders: number
  } = {
    configured: [],
    renders: 0,
  }
  const backend = {
    kind: 'webgl2',
    canvas: {} as HTMLCanvasElement,
    configure: (passes: readonly Pass[], size: OutputSize) =>
      calls.configured.push([passes, size]),
    render: () => {
      calls.renders += 1
    },
    dispose: vi.fn(),
  } satisfies FilterBackend
  const clock = new FakeVideoClock()
  const onActiveChange = vi.fn()
  const enhancer = createVideoEnhancer({
    video: {
      videoWidth: 1280,
      videoHeight: 720,
      readyState: 4,
    } as HTMLVideoElement,
    backend,
    clock,
    container: () => ({ width: 960, height: 540 }),
    dpr: () => 1,
    onActiveChange,
    ...options,
  })
  enhancer.update(settings)
  return { calls, clock, enhancer, onActiveChange, backend }
}

describe('createVideoEnhancer', () => {
  it('stays idle while every option is off', () => {
    const { calls, clock, onActiveChange } = setup(on({}))
    expect(clock.pending).toBe(0)
    expect(calls.configured).toHaveLength(0)
    expect(onActiveChange).not.toHaveBeenCalledWith(true)
  })

  it('configures the backend and renders once per frame', () => {
    const { calls, clock, onActiveChange } = setup(on({ upscaler: 'fsr1' }))
    expect(onActiveChange).toHaveBeenLastCalledWith(true)
    expect(calls.configured[0][0].map((p) => p.id)).toEqual([
      'anime4k-restore-s',
      'easu',
      'rcas',
    ])
    const before = calls.renders
    clock.tick(0)
    clock.tick(0.04)
    expect(calls.renders).toBe(before + 2)
  })

  it('waits for the picture of a new source instead of failing', () => {
    const video = { videoWidth: 1280, videoHeight: 720, readyState: 1 }
    const onError = vi.fn()
    const { calls, clock } = setup(on({ upscaler: 'fsr1' }), {
      video: video as unknown as HTMLVideoElement,
      onError,
    })
    expect(calls.renders).toBe(0)
    expect(onError).not.toHaveBeenCalled()
    video.readyState = 2
    clock.tick(0)
    expect(calls.renders).toBe(1)
  })

  it('fits the container when nothing upscales', () => {
    const { calls } = setup(on({ deband: 35 }))
    expect(calls.configured[0][1]).toEqual({ width: 960, height: 540 })
  })

  it('stops and reports inactive when settings turn everything off', () => {
    const { clock, enhancer, onActiveChange } = setup(on({ upscaler: 'cas' }))
    enhancer.update(on({}))
    expect(clock.pending).toBe(0)
    expect(onActiveChange).toHaveBeenLastCalledWith(false)
  })

  it('suspends while casting and resumes afterwards', () => {
    const { clock, enhancer, onActiveChange } = setup(on({ upscaler: 'cas' }))
    enhancer.suspend(true)
    expect(clock.pending).toBe(0)
    expect(onActiveChange).toHaveBeenLastCalledWith(false)
    enhancer.suspend(false)
    expect(clock.pending).toBe(1)
    expect(onActiveChange).toHaveBeenLastCalledWith(true)
  })

  it('ignores settings changes while suspended', () => {
    const { clock, enhancer } = setup(on({ upscaler: 'cas' }))
    enhancer.suspend(true)
    enhancer.update(on({ upscaler: 'fsr1' }))
    expect(clock.pending).toBe(0)
    enhancer.suspend(false)
    expect(clock.pending).toBe(1)
  })

  it('auto-disables when slow frames persist and the user allowed it', () => {
    let calls = 0
    const now = vi.fn(() => (calls++ % 2 === 0 ? calls * 50 : calls * 50 + 90))
    const onAutoDisable = vi.fn()
    const { clock, onActiveChange } = setup(
      on({ upscaler: 'cas', autoDisable: true }),
      { now, onAutoDisable, monitor: { window: 2, slowWindows: 2 } }
    )
    for (let i = 0; i < 20; i++) clock.tick(i)
    expect(onAutoDisable).toHaveBeenCalledTimes(1)
    expect(onActiveChange).toHaveBeenLastCalledWith(false)
    expect(clock.pending).toBe(0)
  })

  it('disposes the backend', () => {
    const { enhancer, backend } = setup(on({ upscaler: 'cas' }))
    enhancer.dispose()
    expect(backend.dispose).toHaveBeenCalled()
  })
})
