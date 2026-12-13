import { describe, expect, it, vi } from 'vitest'
import { detectCapabilities } from '@player/filters/capabilities'
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import type { FilterBackend } from '@player/filters/types'
import {
  createStillEnhance,
  reduceStillStatus,
  type StillEvent,
} from '@player/services/enhance'

const image = { naturalWidth: 800, naturalHeight: 1200 } as HTMLImageElement
const settings = {
  ...DEFAULT_FILTER_SETTINGS,
  enabled: true,
  upscaler: 'cas' as const,
  output: 2160 as const,
}

function setup(env = { webgpu: false, webgl2: true }, timeoutMs = 50) {
  const backend = {
    kind: 'webgl2',
    canvas: {} as HTMLCanvasElement,
    configure: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
  } satisfies FilterBackend
  const events: StillEvent[] = []
  const loadImage = vi.fn(async () => image)
  const snapshot = vi.fn(async () => 'blob:ok')
  const still = createStillEnhance({
    detect: async () => detectCapabilities(env),
    loadBackend: async () => backend,
    loadImage,
    snapshot,
    report: (event) => events.push(event),
    timeoutMs,
  })
  const run = (url = '/a.webp', patch = {}) =>
    still.enhance({
      url,
      settings: { ...settings, ...patch },
      container: { width: 400, height: 600 },
      dpr: 1,
    })
  return { backend, events, loadImage, snapshot, run }
}

describe('still enhance status', () => {
  it('reports pending then ready for a page', async () => {
    const { run, events } = setup()
    expect(await run()).toBe('blob:ok')
    expect(events.map((event) => event.type)).toEqual(['pending', 'ready'])
  })

  it('retries a transient failure once and then succeeds', async () => {
    const { run, loadImage, events } = setup()
    loadImage.mockRejectedValueOnce(new Error('network'))
    expect(await run()).toBe('blob:ok')
    expect(loadImage).toHaveBeenCalledTimes(2)
    expect(events.at(-1)).toEqual({ type: 'ready' })
  })

  it('falls back with a failed notice after the retry fails too', async () => {
    const { run, loadImage, events } = setup()
    loadImage.mockRejectedValue(new Error('network'))
    expect(await run()).toBeNull()
    expect(loadImage).toHaveBeenCalledTimes(2)
    expect(events.at(-1)).toEqual({ type: 'fallback', reason: 'failed' })
  })

  it('treats a render that never settles as failed', async () => {
    const { run, loadImage, events } = setup()
    loadImage.mockImplementation(() => new Promise(() => {}))
    expect(await run()).toBeNull()
    expect(events.at(-1)).toEqual({ type: 'fallback', reason: 'failed' })
  })

  it('explains an unsupported device and does not retry', async () => {
    const { run, loadImage, events } = setup({ webgpu: false, webgl2: false })
    expect(await run()).toBeNull()
    expect(loadImage).not.toHaveBeenCalled()
    expect(events.at(-1)).toEqual({ type: 'fallback', reason: 'unsupported' })
  })

  it('explains a page too large for the GPU and does not retry', async () => {
    const { run, loadImage, events } = setup()
    loadImage.mockResolvedValue({
      naturalWidth: 800,
      naturalHeight: 40000,
    } as HTMLImageElement)
    expect(await run()).toBeNull()
    expect(loadImage).toHaveBeenCalledTimes(1)
    expect(events.at(-1)).toEqual({ type: 'fallback', reason: 'too-large' })
  })

  it('renders again when only the output preset changes', async () => {
    const { run, snapshot } = setup()
    await run('/a.webp', { output: 2160 })
    await run('/a.webp', { output: 1440 })
    expect(snapshot).toHaveBeenCalledTimes(2)
  })

  it('stays silent while the filters are off', async () => {
    const { run, events } = setup()
    expect(await run('/a.webp', { enabled: false })).toBeNull()
    expect(events).toEqual([])
  })
})

describe('reduceStillStatus', () => {
  const idle = { pending: 0, notice: null, isActive: false }

  it('counts pending pages and clears the notice on success', () => {
    const busy = reduceStillStatus(
      { ...idle, notice: 'old' },
      { type: 'pending' }
    )
    expect(busy).toEqual({ pending: 1, notice: null, isActive: false })
    expect(reduceStillStatus(busy, { type: 'ready' })).toEqual({
      pending: 0,
      notice: null,
      isActive: true,
    })
  })

  it('turns a fallback into a notice that names the reason', () => {
    const busy = reduceStillStatus(idle, { type: 'pending' })
    const next = reduceStillStatus(busy, {
      type: 'fallback',
      reason: 'unsupported',
    })
    expect(next.pending).toBe(0)
    expect(next.isActive).toBe(false)
    expect(next.notice).toMatch(/unavailable.*original/i)
  })
})
