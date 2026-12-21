// @vitest-environment happy-dom
/**
 * The capabilities hook hands React a stable snapshot, also while the video
 * plays on another screen (React #185 otherwise).
 *
 * @module domains/player/__tests__/services/enhance-caps-hook
 */
import { detectCapabilities } from '@player/filters'
import {
  createIdleRuntime,
  enhanceStore,
  patchEnhance,
  useEnhanceCaps,
} from '@player/services/enhance'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook, unmountAll } from '@player/__tests__/helpers/render-hook'

vi.mock('@config/env')

const caps = () => detectCapabilities({ webgpu: false, webgl2: true })

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterEach(() => {
  unmountAll()
  enhanceStore.setState(createIdleRuntime(), true)
  vi.restoreAllMocks()
})

describe('useEnhanceCaps', () => {
  it('renders with remote playback on without looping (no #185)', () => {
    patchEnhance({ caps: caps(), isRemote: true })
    const { result } = renderHook(() => useEnhanceCaps())
    expect(result.current?.cleanup.available).toBe(false)
    const errors = (console.error as ReturnType<typeof vi.fn>).mock.calls
    expect(JSON.stringify(errors)).not.toMatch(
      /getSnapshot|Maximum update depth/
    )
  })

  it('returns the same object across re-renders for the same state', () => {
    patchEnhance({ caps: caps(), isRemote: true })
    const { result } = renderHook(() => useEnhanceCaps())
    const first = result.current
    act(() => patchEnhance({ isActive: true }))
    expect(result.current).toBe(first)
  })
})
