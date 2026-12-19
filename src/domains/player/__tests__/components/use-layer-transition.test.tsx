// @vitest-environment happy-dom
/**
 * Layer transition hook: machine lifecycle, mode requests and route swaps.
 *
 * @module domains/player/__tests__/components/use-layer-transition
 */
import { useLayerTransition } from '@player/components/MediaShell/use-layer-transition'
import type { LayerMode } from '@player/types'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook, unmountAll } from '@player/__tests__/helpers/render-hook'

const m = vi.hoisted(() => ({
  request: vi.fn(),
  leave: vi.fn(),
  dispose: vi.fn(),
  create: vi.fn(),
  storeMode: 'docked',
}))
vi.mock('@player/components/MediaShell/layer-transition', () => ({
  createLayerTransition: (options: unknown) => {
    m.create(options)
    return { request: m.request, leave: m.leave, dispose: m.dispose }
  },
}))
vi.mock('@player/stores/use-player-store/store', () => ({
  playerStore: { getState: () => ({ ui: { layerMode: m.storeMode } }) },
}))

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  m.storeMode = 'docked'
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce'),
  }))
  // happy-dom keeps `window.matchMedia` separate from the global stub.
  window.matchMedia = ((query: string) => ({
    matches: query.includes('reduce'),
  })) as never
})
afterEach(() => {
  unmountAll()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('useLayerTransition', () => {
  it('starts steady on the given mode and requests it on mount', () => {
    const { result, unmount } = renderHook(() =>
      useLayerTransition('mini' as LayerMode)
    )
    expect(result.current).toEqual({ shown: 'mini', phase: 'steady' })
    expect(m.request).toHaveBeenCalledWith('mini')
    unmount()
  })

  it('reads the reduced-motion preference for the machine', () => {
    renderHook(() => useLayerTransition('mini' as LayerMode))
    expect(m.create.mock.calls[0][0].isReducedMotion()).toBe(true)
  })

  it('publishes the state the machine reports', () => {
    const { result } = renderHook(() => useLayerTransition('mini' as LayerMode))
    act(() =>
      m.create.mock.calls[0][0].onChange({ shown: 'docked', phase: 'enter' })
    )
    expect(result.current).toEqual({ shown: 'docked', phase: 'enter' })
  })

  it('hides on route swap and re-sends the store mode once loaded', () => {
    const { unmount } = renderHook(() =>
      useLayerTransition('mini' as LayerMode)
    )
    m.request.mockClear()
    document.dispatchEvent(new Event('astro:before-swap'))
    expect(m.leave).toHaveBeenCalledOnce()

    m.storeMode = 'docked'
    document.dispatchEvent(new Event('astro:page-load'))
    document.dispatchEvent(new Event('astro:page-load'))
    vi.runAllTimers()
    expect(m.request.mock.calls).toEqual([['docked']])
    unmount()
  })

  it('disposes the machine and stops listening on unmount', () => {
    const { unmount } = renderHook(() =>
      useLayerTransition('mini' as LayerMode)
    )
    unmount()
    expect(m.dispose).toHaveBeenCalledOnce()
    document.dispatchEvent(new Event('astro:before-swap'))
    expect(m.leave).not.toHaveBeenCalled()
  })
})
