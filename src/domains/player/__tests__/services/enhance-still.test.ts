import { describe, expect, it, vi } from 'vitest'
import { detectCapabilities } from '@player/filters/capabilities'
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import type { FilterBackend } from '@player/filters/types'
import { createStillEnhance } from '@player/services/enhance'

const image = { naturalWidth: 800, naturalHeight: 1200 } as HTMLImageElement
const settings = {
  ...DEFAULT_FILTER_SETTINGS,
  enabled: true,
  upscaler: 'cas' as const,
}

function setup(env = { webgpu: false, webgl2: true }) {
  const backend = {
    kind: 'webgl2',
    canvas: {} as HTMLCanvasElement,
    configure: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
  } satisfies FilterBackend
  const loadBackend = vi.fn(async () => backend)
  const snapshot = vi.fn(
    async () => ({ close: vi.fn() }) as unknown as ImageBitmap
  )
  const still = createStillEnhance({
    detect: async () => detectCapabilities(env),
    loadBackend,
    snapshot,
  })
  const run = (pageKey: string, patch = {}) =>
    still.enhance({
      image,
      pageKey,
      settings: { ...settings, ...patch },
      container: { width: 400, height: 600 },
      dpr: 1,
    })
  return { still, backend, loadBackend, snapshot, run }
}

describe('createStillEnhance', () => {
  it('returns null while off and never loads the backend', async () => {
    const { run, loadBackend } = setup()
    expect(await run('a', { enabled: false })).toBeNull()
    expect(loadBackend).not.toHaveBeenCalled()
  })

  it('renders a page once and serves the repeat from the cache', async () => {
    const { run, snapshot, loadBackend } = setup()
    const first = await run('a')
    expect(first).not.toBeNull()
    expect(await run('a')).toBe(first)
    expect(snapshot).toHaveBeenCalledTimes(1)
    await run('b')
    expect(loadBackend).toHaveBeenCalledTimes(1)
  })

  it('shows the original on an unsupported device', async () => {
    const { run, loadBackend } = setup({ webgpu: false, webgl2: false })
    expect(await run('a')).toBeNull()
    expect(loadBackend).not.toHaveBeenCalled()
  })

  it('shows the original when the backend fails', async () => {
    const { still, backend } = setup()
    backend.render.mockImplementation(() => {
      throw new Error('lost')
    })
    const result = await still.enhance({
      image,
      pageKey: 'a',
      settings,
      container: { width: 400, height: 600 },
      dpr: 1,
    })
    expect(result).toBeNull()
  })

  it('releases the backend and the cache on dispose', async () => {
    const { still, backend, run } = setup()
    const bitmap = await run('a')
    still.dispose()
    await Promise.resolve()
    expect(bitmap?.close).toHaveBeenCalled()
    expect(backend.dispose).toHaveBeenCalled()
  })
})
