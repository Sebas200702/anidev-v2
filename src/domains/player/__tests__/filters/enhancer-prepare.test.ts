import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import { createVideoEnhancer } from '@player/filters/enhancer'
import type { FilterBackend, FilterSettings, Pass } from '@player/filters/types'
import { FakeVideoClock } from '@player/__tests__/helpers/frame-clock'

const on = (patch: Partial<FilterSettings>): FilterSettings => ({
  ...DEFAULT_FILTER_SETTINGS,
  enabled: true,
  ...patch,
})

function setup(prepare: (passes: readonly Pass[]) => Promise<void>) {
  const configure = vi.fn()
  const backend = {
    kind: 'webgl2',
    canvas: {} as HTMLCanvasElement,
    prepare,
    configure,
    render: vi.fn(),
    dispose: vi.fn(),
  } satisfies FilterBackend
  const onError = vi.fn()
  const onActiveChange = vi.fn()
  const enhancer = createVideoEnhancer({
    video: { videoWidth: 1280, videoHeight: 720 } as HTMLVideoElement,
    backend,
    clock: new FakeVideoClock(),
    container: () => ({ width: 1920, height: 1080 }),
    dpr: () => 1,
    onError,
    onActiveChange,
  })
  return { configure, enhancer, onError, onActiveChange }
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('createVideoEnhancer with lazy shader files', () => {
  it('waits for prepare before configuring and starting', async () => {
    let release = () => {}
    const { configure, enhancer, onActiveChange } = setup(
      () => new Promise<void>((resolve) => (release = resolve))
    )
    enhancer.update(on({ upscaler: 'anime4k-light' }))
    expect(configure).not.toHaveBeenCalled()
    expect(onActiveChange).not.toHaveBeenCalled()
    release()
    await tick()
    expect(configure).toHaveBeenCalledTimes(1)
    expect(onActiveChange).toHaveBeenLastCalledWith(true)
  })

  it('ignores a prepare that finished after the settings changed', async () => {
    let release = () => {}
    const { configure, enhancer } = setup(
      () => new Promise<void>((resolve) => (release = resolve))
    )
    enhancer.update(on({ upscaler: 'anime4k-light' }))
    enhancer.update(on({}))
    release()
    await tick()
    expect(configure).not.toHaveBeenCalled()
  })

  it('reports an error and stays off when the files cannot load', async () => {
    const { configure, enhancer, onError, onActiveChange } = setup(() =>
      Promise.reject(new Error('offline'))
    )
    enhancer.update(on({ upscaler: 'anime4k-quality' }))
    await tick()
    expect(onError).toHaveBeenCalledTimes(1)
    expect(configure).not.toHaveBeenCalled()
    expect(onActiveChange).not.toHaveBeenCalledWith(true)
  })
})
