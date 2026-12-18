// @vitest-environment happy-dom
/**
 * `useIdleTimer`: idles after the delay, wakes on listened events, and can be
 * disabled.
 *
 * @module shared/__tests__/hooks/use-idle-timer
 */
import { useIdleTimer } from '@hooks/use-idle-timer'
import { renderHook, unmountAll } from '@player/__tests__/helpers/render-hook'
import { act, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const EVENTS = ['pointermove', 'keydown'] as const

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  unmountAll()
  vi.useRealTimers()
})

const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

describe('useIdleTimer', () => {
  it('starts awake and idles after the delay', () => {
    const { result } = renderHook(() => useIdleTimer(1000, { events: EVENTS }))
    expect(result.current.isIdle).toBe(false)
    advance(999)
    expect(result.current.isIdle).toBe(false)
    advance(1)
    expect(result.current.isIdle).toBe(true)
  })

  it('wakes and restarts the delay on a listened event', () => {
    const { result } = renderHook(() => useIdleTimer(1000, { events: EVENTS }))
    advance(1000)
    expect(result.current.isIdle).toBe(true)
    act(() => void document.dispatchEvent(new Event('keydown')))
    expect(result.current.isIdle).toBe(false)
    advance(999)
    expect(result.current.isIdle).toBe(false)
    advance(1)
    expect(result.current.isIdle).toBe(true)
  })

  it('ignores events it was not told to listen to', () => {
    const { result } = renderHook(() => useIdleTimer(1000, { events: EVENTS }))
    advance(500)
    act(() => void document.dispatchEvent(new Event('wheel')))
    advance(500)
    expect(result.current.isIdle).toBe(true)
  })

  it('restart() re-arms the timer without clearing the idle flag', () => {
    const { result } = renderHook(() => useIdleTimer(1000))
    advance(500)
    act(() => result.current.restart())
    advance(999)
    expect(result.current.isIdle).toBe(false)
    advance(1)
    expect(result.current.isIdle).toBe(true)
    act(() => result.current.restart())
    expect(result.current.isIdle).toBe(true)
  })

  it('never reports idle while disabled and re-arms when enabled again', () => {
    const { result } = renderHook(() => {
      const [enabled, setEnabled] = useState(false)
      return { ...useIdleTimer(1000, { enabled }), setEnabled }
    })
    advance(5000)
    expect(result.current.isIdle).toBe(false)
    act(() => result.current.setEnabled(true))
    advance(999)
    expect(result.current.isIdle).toBe(false)
    advance(1)
    expect(result.current.isIdle).toBe(true)
    act(() => result.current.setEnabled(false))
    expect(result.current.isIdle).toBe(false)
  })

  it('removes its listeners and timer on unmount', () => {
    const remove = vi.spyOn(document, 'removeEventListener')
    const { unmount } = renderHook(() => useIdleTimer(1000, { events: EVENTS }))
    unmount()
    expect(remove).toHaveBeenCalledWith('pointermove', expect.any(Function))
    expect(vi.getTimerCount()).toBe(0)
  })
})
