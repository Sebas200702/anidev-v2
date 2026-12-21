import { beforeEach, describe, expect, it, vi } from 'vitest'
import { detectCapabilities } from '@player/filters/capabilities'
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import type { FilterBackend } from '@player/filters/types'
import {
  createIdleRuntime,
  createVideoEnhance,
  enhanceStore,
} from '@player/services/enhance'
import { FakeVideoClock } from '@player/__tests__/helpers/frame-clock'

function setup(readyState: number) {
  const listeners = new Map<string, () => void>()
  const video = {
    videoWidth: readyState > 1 ? 1280 : 0,
    videoHeight: readyState > 1 ? 720 : 0,
    readyState,
    addEventListener: (name: string, fn: () => void) =>
      void listeners.set(name, fn),
    removeEventListener: (name: string) => void listeners.delete(name),
  }
  const canvas = { remove: vi.fn(), className: '', hidden: false }
  const backend = {
    kind: 'webgl2',
    canvas: canvas as unknown as HTMLCanvasElement,
    configure: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
  } satisfies FilterBackend
  const onActiveChange = vi.fn()
  const clock = new FakeVideoClock()
  const flow = createVideoEnhance({
    video: video as unknown as HTMLVideoElement,
    host: { append: vi.fn() },
    clock,
    container: () => ({ width: 960, height: 540 }),
    dpr: () => 1,
    onActiveChange,
    onAutoDisable: vi.fn(),
    detect: async () => detectCapabilities({ webgpu: false, webgl2: true }),
    loadBackend: async () => backend,
  })
  const settings = {
    ...DEFAULT_FILTER_SETTINGS,
    enabled: true,
    upscaler: 'fsr1' as const,
  }
  return {
    flow,
    video,
    canvas,
    onActiveChange,
    listeners,
    settings,
    backend,
    clock,
  }
}

describe('enhance fallback without a picture', () => {
  beforeEach(() => enhanceStore.setState(createIdleRuntime(), true))

  it('keeps the plain video visible and the canvas hidden until a frame exists', async () => {
    const { flow, canvas, onActiveChange, settings } = setup(0)
    await flow.sync(settings)
    expect(canvas.hidden).toBe(true)
    expect(onActiveChange).not.toHaveBeenCalledWith(true)
    expect(enhanceStore.getState().isActive).toBe(false)
  })

  it('swaps to the canvas once the video has a frame', async () => {
    const { flow, video, canvas, onActiveChange, listeners, settings } =
      setup(0)
    await flow.sync(settings)
    video.readyState = 4
    video.videoWidth = 1280
    listeners.get('loadeddata')?.()
    expect(canvas.hidden).toBe(false)
    expect(onActiveChange).toHaveBeenLastCalledWith(true)
    expect(enhanceStore.getState().isActive).toBe(true)
  })

  it('falls back to the plain video when the source is emptied', async () => {
    const { flow, video, canvas, onActiveChange, listeners, settings } =
      setup(4)
    await flow.sync(settings)
    expect(canvas.hidden).toBe(false)
    video.readyState = 0
    listeners.get('emptied')?.()
    expect(canvas.hidden).toBe(true)
    expect(onActiveChange).toHaveBeenLastCalledWith(false)
  })

  it('stops listening to the video on turn off', async () => {
    const { flow, listeners, settings } = setup(4)
    await flow.sync(settings)
    expect(listeners.size).toBeGreaterThan(0)
    await flow.sync({ ...settings, enabled: false })
    expect(listeners.size).toBe(0)
  })
})

describe('enhance fallback when rendering throws', () => {
  beforeEach(() => enhanceStore.setState(createIdleRuntime(), true))

  it('reverts to the plain video and flags the failure', async () => {
    const { flow, canvas, onActiveChange, settings, backend, clock } = setup(4)
    let renders = 0
    backend.render.mockImplementation(() => {
      renders += 1
      if (renders === 2) throw new Error('context lost')
    })
    await flow.sync(settings)
    expect(enhanceStore.getState().isActive).toBe(true)
    clock.tick(0)
    expect(canvas.remove).toHaveBeenCalled()
    expect(onActiveChange).toHaveBeenLastCalledWith(false)
    expect(enhanceStore.getState().isActive).toBe(false)
    expect(enhanceStore.getState().notice).toBe('failed')
  })
})
