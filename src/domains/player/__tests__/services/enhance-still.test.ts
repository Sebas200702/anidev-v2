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
  const loadImage = vi.fn(async () => image)
  let count = 0
  const snapshot = vi.fn(async () => `blob:page-${++count}`)
  const release = vi.fn()
  const still = createStillEnhance({
    detect: async () => detectCapabilities(env),
    loadBackend,
    loadImage,
    snapshot,
    release,
  })
  const run = (url: string, patch = {}) =>
    still.enhance({
      url,
      settings: { ...settings, ...patch },
      container: { width: 400, height: 600 },
      dpr: 1,
    })
  return { still, backend, loadBackend, loadImage, snapshot, release, run }
}

describe('createStillEnhance', () => {
  it('returns null while off and never loads anything', async () => {
    const { run, loadBackend, loadImage } = setup()
    expect(await run('/a.webp', { enabled: false })).toBeNull()
    expect(loadBackend).not.toHaveBeenCalled()
    expect(loadImage).not.toHaveBeenCalled()
  })

  it('renders a page once and serves the repeat from the cache', async () => {
    const { run, snapshot, loadBackend } = setup()
    const first = await run('/a.webp')
    expect(first).toBe('blob:page-1')
    expect(await run('/a.webp')).toBe(first)
    expect(snapshot).toHaveBeenCalledTimes(1)
    await run('/b.webp')
    expect(loadBackend).toHaveBeenCalledTimes(1)
  })

  it('shows the original on an unsupported device', async () => {
    const { run, loadBackend } = setup({ webgpu: false, webgl2: false })
    expect(await run('/a.webp')).toBeNull()
    expect(loadBackend).not.toHaveBeenCalled()
  })

  it('shows the original when the page cannot be read or rendered', async () => {
    const { run, loadImage, backend } = setup()
    loadImage.mockRejectedValue(new Error('cors'))
    expect(await run('/a.webp')).toBeNull()
    loadImage.mockResolvedValue(image)
    backend.render.mockImplementation(() => {
      throw new Error('lost')
    })
    expect(await run('/b.webp')).toBeNull()
  })

  it('releases the backend and the cache on dispose', async () => {
    const { still, backend, release, run } = setup()
    await run('/a.webp')
    still.dispose()
    await Promise.resolve()
    expect(release).toHaveBeenCalledWith('blob:page-1')
    expect(backend.dispose).toHaveBeenCalled()
  })
})
