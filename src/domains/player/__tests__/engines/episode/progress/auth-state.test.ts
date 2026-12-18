// @vitest-environment happy-dom
/**
 * Unit tests for episode progress auth-state detection (dock attribute +
 * client-hydrated shell cache fallback + 401 latch).
 *
 * @module domains/player/__tests__/engines/episode/progress/auth-state
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const readCachedShell = vi.fn<() => { user: { id: string } | null } | null>()

vi.mock('@utils/client-session', () => ({
  readCachedShell: () => readCachedShell(),
}))

import {
  isSignedIn,
  markUnauthorized,
  resetAuthState,
} from '@player/engines/episode/progress/auth-state'

const renderDock = (signedIn: 'true' | 'false') => {
  document.body.innerHTML = `<div data-player-dock data-signed-in="${signedIn}"></div>`
}

describe('episode progress auth-state', () => {
  beforeEach(() => {
    resetAuthState()
    document.body.innerHTML = ''
    readCachedShell.mockReset()
    readCachedShell.mockReturnValue(null)
  })

  afterEach(() => {
    resetAuthState()
    vi.unstubAllGlobals()
  })

  it('returns true when no dock is on the page', () => {
    expect(isSignedIn()).toBe(true)
  })

  it('returns true when the dock says signed in', () => {
    renderDock('true')
    expect(isSignedIn()).toBe(true)
    expect(readCachedShell).not.toHaveBeenCalled()
  })

  it('returns false when the dock says anonymous and no cached shell user exists', () => {
    renderDock('false')
    readCachedShell.mockReturnValue(null)
    expect(isSignedIn()).toBe(false)

    readCachedShell.mockReturnValue({ user: null })
    expect(isSignedIn()).toBe(false)
  })

  it('falls back to readCachedShell when the dock has not hydrated yet', () => {
    renderDock('false')
    readCachedShell.mockReturnValue({ user: { id: 'u1' } })
    expect(isSignedIn()).toBe(true)
  })

  it('latches false after markUnauthorized even with signed-in dock or cached shell', () => {
    renderDock('true')
    readCachedShell.mockReturnValue({ user: { id: 'u1' } })
    markUnauthorized()
    expect(isSignedIn()).toBe(false)

    resetAuthState()
    expect(isSignedIn()).toBe(true)
  })
})
