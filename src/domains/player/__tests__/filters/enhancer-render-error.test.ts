import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import { createVideoEnhancer } from '@player/filters/enhancer'
import type { FilterBackend } from '@player/filters/types'
import { FakeVideoClock } from '@player/__tests__/helpers/frame-clock'

function setup(failOn: number) {
  let renders = 0
  const backend = {
    kind: 'webgl2',
    canvas: {} as HTMLCanvasElement,
    configure: vi.fn(),
    render: () => {
      renders += 1
      if (renders === failOn) throw new Error('context lost')
    },
    dispose: vi.fn(),
  } satisfies FilterBackend
  const clock = new FakeVideoClock()
  const onError = vi.fn()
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
    onError,
    onActiveChange,
  })
  enhancer.update({
    ...DEFAULT_FILTER_SETTINGS,
    enabled: true,
    upscaler: 'fsr1',
  })
  return { clock, onError, onActiveChange, enhancer }
}

describe('createVideoEnhancer render errors', () => {
  it('reports a render that throws once, stops the loop and goes inactive', () => {
    const { clock, onError, onActiveChange } = setup(2)
    clock.tick(0)
    expect(onError).toHaveBeenCalledTimes(1)
    expect(onError.mock.calls[0][0]).toBeInstanceOf(Error)
    expect(clock.pending).toBe(0)
    expect(onActiveChange).toHaveBeenLastCalledWith(false)
    clock.tick(0.04)
    expect(onError).toHaveBeenCalledTimes(1)
  })

  it('does not go active when the first render throws', () => {
    const { clock, onError, onActiveChange } = setup(1)
    expect(onError).toHaveBeenCalledTimes(1)
    expect(clock.pending).toBe(0)
    expect(onActiveChange).not.toHaveBeenCalledWith(true)
  })
})
