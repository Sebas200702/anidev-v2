// @vitest-environment happy-dom
/**
 * Layer follow hook: which browser events re-sync the media layer.
 *
 * @module domains/player/__tests__/components/use-layer-follow
 */
import { useLayerFollow } from '@player/components/MediaShell/use-layer-follow'
import { renderHook, unmountAll } from '@player/__tests__/helpers/render-hook'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({ sync: vi.fn() }))
vi.mock('@player/components/MediaShell/layer-sync', () => ({
  configureLayer: vi.fn(),
  holdLayer: vi.fn(),
  releaseLayer: vi.fn(),
  requestLayerSync: m.sync,
}))

const layerRef = { current: document.createElement('div') }

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  )
})

afterEach(() => {
  unmountAll()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('useLayerFollow visual viewport', () => {
  it.each(['resize', 'scroll'])('re-syncs on visualViewport %s', (type) => {
    const viewport = new EventTarget()
    vi.stubGlobal('visualViewport', viewport)
    Object.defineProperty(window, 'visualViewport', {
      value: viewport,
      configurable: true,
    })
    renderHook(() => useLayerFollow(layerRef, 'docked', 'steady', 'a'))
    m.sync.mockClear()
    viewport.dispatchEvent(new Event(type))
    expect(m.sync).toHaveBeenCalled()
  })

  it('stops listening after unmount', () => {
    const viewport = new EventTarget()
    Object.defineProperty(window, 'visualViewport', {
      value: viewport,
      configurable: true,
    })
    renderHook(() => useLayerFollow(layerRef, 'docked', 'steady', 'a'))
    unmountAll()
    m.sync.mockClear()
    viewport.dispatchEvent(new Event('resize'))
    expect(m.sync).not.toHaveBeenCalled()
  })

  it('works without a visual viewport', () => {
    Object.defineProperty(window, 'visualViewport', {
      value: null,
      configurable: true,
    })
    expect(() =>
      renderHook(() => useLayerFollow(layerRef, 'docked', 'steady', 'a'))
    ).not.toThrow()
  })
})
