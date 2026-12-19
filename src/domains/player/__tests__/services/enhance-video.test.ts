import { beforeEach, describe, expect, it, vi } from 'vitest'
import { detectCapabilities } from '@player/filters/capabilities'
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import type { FilterBackend, FilterSettings } from '@player/filters/types'
import {
  createIdleRuntime,
  createVideoEnhance,
  enhanceStore,
} from '@player/services/enhance'
import { FakeVideoClock } from '@player/__tests__/helpers/frame-clock'

const on = (patch: Partial<FilterSettings> = {}): FilterSettings => ({
  ...DEFAULT_FILTER_SETTINGS,
  enabled: true,
  upscaler: 'fsr1',
  ...patch,
})

function setup(env = { webgpu: false, webgl2: true }, extra = {}) {
  const canvas = {
    remove: vi.fn(),
    className: '',
    hidden: false,
  } as unknown as HTMLCanvasElement
  const backend = {
    kind: 'webgl2',
    canvas,
    configure: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
  } satisfies FilterBackend
  const host = { append: vi.fn() }
  const clock = new FakeVideoClock()
  const onActiveChange = vi.fn()
  const onAutoDisable = vi.fn()
  const loadBackend = vi.fn(async () => backend)
  const flow = createVideoEnhance({
    video: {
      videoWidth: 1280,
      videoHeight: 720,
      readyState: 4,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as HTMLVideoElement,
    host,
    clock,
    container: () => ({ width: 960, height: 540 }),
    dpr: () => 1,
    onActiveChange,
    onAutoDisable,
    detect: async () => detectCapabilities(env),
    loadBackend,
    ...extra,
  })
  return {
    flow,
    host,
    canvas,
    backend,
    clock,
    onActiveChange,
    onAutoDisable,
    loadBackend,
  }
}

describe('createVideoEnhance', () => {
  beforeEach(() => enhanceStore.setState(createIdleRuntime(), true))

  it('loads nothing while the filters are off', async () => {
    const { flow, loadBackend, host } = setup()
    await flow.sync(DEFAULT_FILTER_SETTINGS)
    expect(loadBackend).not.toHaveBeenCalled()
    expect(host.append).not.toHaveBeenCalled()
  })

  it('enables: canvas mounted, video hidden, frames rendered', async () => {
    const { flow, host, canvas, backend, clock, onActiveChange } = setup()
    await flow.sync(on())
    expect(host.append).toHaveBeenCalledWith(canvas)
    // Letterbox bars must be opaque, or the poster shows behind the picture.
    expect(canvas.className).toContain('bg-black')
    expect(onActiveChange).toHaveBeenLastCalledWith(true)
    expect(enhanceStore.getState().isActive).toBe(true)
    const before = vi.mocked(backend.render).mock.calls.length
    clock.tick(0)
    expect(backend.render.mock.calls).toHaveLength(before + 1)
  })

  it('disables: canvas removed, backend released, video shown again', async () => {
    const { flow, canvas, backend, onActiveChange } = setup()
    await flow.sync(on())
    await flow.sync({ ...on(), enabled: false })
    expect(canvas.remove).toHaveBeenCalled()
    expect(backend.dispose).toHaveBeenCalled()
    expect(onActiveChange).toHaveBeenLastCalledWith(false)
    expect(enhanceStore.getState().isActive).toBe(false)
  })

  it('retunes a running pipeline without loading the backend twice', async () => {
    const { flow, loadBackend } = setup()
    await flow.sync(on())
    await flow.sync(on({ upscaler: 'cas' }))
    expect(loadBackend).toHaveBeenCalledTimes(1)
  })

  it('suspends under Remote Playback and resumes', async () => {
    const { flow, clock } = setup()
    await flow.sync(on())
    flow.suspend(true)
    expect(enhanceStore.getState().isActive).toBe(false)
    expect(enhanceStore.getState().isRemote).toBe(true)
    expect(clock.pending).toBe(0)
    flow.suspend(false)
    expect(enhanceStore.getState().isActive).toBe(true)
  })

  it('stays suspended when turned on during Remote Playback', async () => {
    const { flow } = setup()
    flow.suspend(true)
    await flow.sync(on())
    expect(enhanceStore.getState().isActive).toBe(false)
  })

  it('does nothing on a device without a graphics backend', async () => {
    const { flow, loadBackend } = setup({ webgpu: false, webgl2: false })
    await flow.sync(on())
    expect(loadBackend).not.toHaveBeenCalled()
    expect(enhanceStore.getState().isActive).toBe(false)
  })

  it('reports a backend that fails to start', async () => {
    const { flow } = setup(undefined, { loadBackend: async () => null })
    await flow.sync(on())
    expect(enhanceStore.getState().notice).toBe('failed')
  })

  it('discards a backend that arrives after the viewer turned it off', async () => {
    let arrive: (backend: FilterBackend) => void = () => {}
    const late = new Promise<FilterBackend>((resolve) => {
      arrive = resolve
    })
    const { flow, backend, host } = setup(undefined, {
      loadBackend: () => late,
    })
    const first = flow.sync(on())
    await Promise.resolve()
    await flow.sync({ ...on(), enabled: false })
    arrive(backend)
    await first
    expect(host.append).not.toHaveBeenCalled()
    expect(backend.dispose).toHaveBeenCalled()
  })

  it('warns when slow and turns itself off only when allowed', async () => {
    let t = 0
    const slow = {
      now: () => (t += 100),
      monitor: { window: 2, slowWindows: 2 },
    }
    const { flow, clock, onAutoDisable } = setup(undefined, { enhancer: slow })
    await flow.sync(on({ autoDisable: true }))
    for (let i = 0; i < 8; i++) clock.tick(i)
    expect(enhanceStore.getState().notice).toBe('auto-disabled')
    expect(onAutoDisable).toHaveBeenCalledTimes(1)
    expect(enhanceStore.getState().isActive).toBe(false)
  })

  it('only warns when auto-disable was not allowed', async () => {
    let t = 0
    const slow = {
      now: () => (t += 100),
      monitor: { window: 2, slowWindows: 2 },
    }
    const { flow, clock, onAutoDisable } = setup(undefined, { enhancer: slow })
    await flow.sync(on())
    for (let i = 0; i < 8; i++) clock.tick(i)
    expect(enhanceStore.getState().notice).toBe('slow')
    expect(onAutoDisable).not.toHaveBeenCalled()
  })

  it('publishes live figures only while the overlay is on', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const { flow } = setup()
    await flow.sync(on())
    vi.advanceTimersByTime(2000)
    expect(enhanceStore.getState().stats).toBeNull()
    await flow.sync(on({ showFrameTime: true }))
    vi.advanceTimersByTime(2000)
    expect(enhanceStore.getState().stats).not.toBeNull()
    await flow.sync(on())
    expect(enhanceStore.getState().stats).toBeNull()
    vi.useRealTimers()
  })
})
