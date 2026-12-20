// @vitest-environment happy-dom
/**
 * The cast button must not reset availability between loads (S2).
 *
 * @module domains/player/__tests__/components/cast-button-refresh
 */
import { castController } from '@player/cast/controller'
import { CastButton } from '@player/components/CastButton'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'

describe('CastButton', () => {
  it('leaves target discovery to the cast engine decorator', () => {
    ;(
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true
    const refresh = vi.spyOn(castController, 'refresh')
    const root = createRoot(document.createElement('div'))
    act(() => root.render(<CastButton />))
    expect(refresh).not.toHaveBeenCalled()
    act(() => root.unmount())
    refresh.mockRestore()
  })
})
