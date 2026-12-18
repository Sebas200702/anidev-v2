// @vitest-environment happy-dom
/**
 * `useMediaQuery`: current match, no match, and live `change` events.
 *
 * @module shared/__tests__/hooks/use-media-query
 */
import { useMediaQuery } from '@hooks/use-media-query'
import { renderHook, unmountAll } from '@player/__tests__/helpers/render-hook'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Listener = () => void

const media = { matches: false, listeners: new Set<Listener>() }
const matchMedia = vi.fn((query: string) => ({
  get matches() {
    return media.matches
  },
  media: query,
  addEventListener: (_: string, listener: Listener) =>
    media.listeners.add(listener),
  removeEventListener: (_: string, listener: Listener) =>
    media.listeners.delete(listener),
}))

beforeEach(() => {
  media.matches = false
  media.listeners.clear()
  matchMedia.mockClear()
  window.matchMedia = matchMedia as never
})
afterEach(unmountAll)

describe('useMediaQuery', () => {
  it('reports a matching query and passes the query string through', () => {
    media.matches = true
    const { result } = renderHook(() => useMediaQuery('(pointer: coarse)'))
    expect(result.current).toBe(true)
    expect(matchMedia).toHaveBeenCalledWith('(pointer: coarse)')
  })

  it('reports false when the query does not match', () => {
    const { result } = renderHook(() => useMediaQuery('(max-width: 767px)'))
    expect(result.current).toBe(false)
  })

  it('follows change events and unsubscribes on unmount', () => {
    const { result, unmount } = renderHook(() => useMediaQuery('(x)'))
    expect(media.listeners.size).toBe(1)
    act(() => {
      media.matches = true
      for (const listener of media.listeners) listener()
    })
    expect(result.current).toBe(true)
    unmount()
    expect(media.listeners.size).toBe(0)
  })
})
