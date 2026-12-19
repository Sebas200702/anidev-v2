// @vitest-environment happy-dom
/**
 * Touch controls visibility: taps toggle, time hides, `canHide=false` shows.
 *
 * @module domains/player/__tests__/components/use-touch-visibility
 */
import { useTouchVisibility } from '@player/components/TouchControls/use-touch-visibility'
import { act, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook, unmountAll } from '@player/__tests__/helpers/render-hook'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  unmountAll()
  vi.useRealTimers()
})

const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

describe('useTouchVisibility', () => {
  it('is visible at first and hides after 3500ms while it can hide', () => {
    const { result } = renderHook(() => useTouchVisibility(true))
    expect(result.current.isVisible).toBe(true)
    advance(3499)
    expect(result.current.isVisible).toBe(true)
    advance(1)
    expect(result.current.isVisible).toBe(false)
  })

  it('wake() postpones the hide but does not bring hidden controls back', () => {
    const { result } = renderHook(() => useTouchVisibility(true))
    advance(3000)
    act(() => result.current.wake())
    advance(3000)
    expect(result.current.isVisible).toBe(true)
    advance(500)
    expect(result.current.isVisible).toBe(false)
    act(() => result.current.wake())
    expect(result.current.isVisible).toBe(false)
  })

  it('a tap toggles, and showing again restarts the countdown', () => {
    const { result } = renderHook(() => useTouchVisibility(true))
    act(() => result.current.toggle())
    expect(result.current.isVisible).toBe(false)
    act(() => result.current.toggle())
    expect(result.current.isVisible).toBe(true)
    advance(3500)
    expect(result.current.isVisible).toBe(false)
    act(() => result.current.toggle())
    expect(result.current.isVisible).toBe(true)
  })

  it('never hides on its own while canHide is false', () => {
    const { result } = renderHook(() => useTouchVisibility(false))
    advance(10_000)
    expect(result.current.isVisible).toBe(true)
  })

  it('comes back when canHide turns false, and a tap can still hide it', () => {
    const { result } = renderHook(() => {
      const [canHide, setCanHide] = useState(true)
      return { ...useTouchVisibility(canHide), setCanHide }
    })
    advance(3500)
    expect(result.current.isVisible).toBe(false)
    act(() => result.current.setCanHide(false))
    expect(result.current.isVisible).toBe(true)
    act(() => result.current.toggle())
    expect(result.current.isVisible).toBe(false)
  })
})
