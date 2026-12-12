import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import { createStillCache } from '@player/filters/still-cache'
import { enhanceStill } from '@player/filters/still'
import type { FilterBackend, FilterSettings } from '@player/filters/types'

const on = (patch: Partial<FilterSettings>): FilterSettings => ({
  ...DEFAULT_FILTER_SETTINGS,
  enabled: true,
  ...patch,
})

const image = { naturalWidth: 800, naturalHeight: 1200 } as HTMLImageElement

function setup() {
  const render = vi.fn()
  const backend = {
    kind: 'webgl2',
    canvas: {} as HTMLCanvasElement,
    configure: vi.fn(),
    render,
    dispose: vi.fn(),
  } satisfies FilterBackend
  const snapshot = vi.fn(async () => ({ id: Math.random() }))
  const cache = createStillCache<{ id: number }>()
  const run = (pageKey: string, settings: FilterSettings) =>
    enhanceStill({
      backend,
      image,
      pageKey,
      settings,
      cache,
      snapshot,
      container: { width: 400, height: 600 },
      dpr: 2,
    })
  return { backend, render, snapshot, run }
}

describe('enhanceStill', () => {
  it('renders once and caches the result per page and settings', async () => {
    const { run, render, snapshot } = setup()
    const first = await run('page-1', on({ upscaler: 'fsr1' }))
    const again = await run('page-1', on({ upscaler: 'fsr1' }))
    expect(again).toBe(first)
    expect(render).toHaveBeenCalledTimes(1)
    expect(snapshot).toHaveBeenCalledTimes(1)
  })

  it('renders again for another page or other settings', async () => {
    const { run, render } = setup()
    await run('page-1', on({ upscaler: 'fsr1' }))
    await run('page-2', on({ upscaler: 'fsr1' }))
    await run('page-1', on({ upscaler: 'cas' }))
    expect(render).toHaveBeenCalledTimes(3)
  })

  it('returns null without touching the GPU when nothing is enabled', async () => {
    const { run, render } = setup()
    expect(await run('page-1', on({}))).toBeNull()
    expect(render).not.toHaveBeenCalled()
  })

  it('sizes the output for the container at device pixel ratio', async () => {
    const { run, backend } = setup()
    await run('page-1', on({ upscaler: 'fsr1' }))
    expect(backend.configure).toHaveBeenCalledWith(expect.any(Array), {
      width: 800,
      height: 1200,
    })
  })
})
