import { describe, expect, it, vi } from 'vitest'

let user: { id: string; isAnonymous?: boolean } | null = null
vi.mock('@utils/client-session', () => ({
  readCachedShell: () => (user ? { user } : null),
}))

import { currentScopedKey, currentUserId } from '@player/utils/storage-scope'

describe('storage scope for anonymous users', () => {
  it('keeps the guest namespace for an anonymous user', () => {
    user = { id: 'anon-1', isAnonymous: true }
    expect(currentUserId()).toBeNull()
    expect(currentScopedKey('base')).toBe('base:guest')
  })

  it('switches to the account namespace only for a real user', () => {
    user = { id: 'u1' }
    expect(currentUserId()).toBe('u1')
    expect(currentScopedKey('base')).toBe('base:user:u1')
    user = { id: 'u2', isAnonymous: false }
    expect(currentUserId()).toBe('u2')
  })

  it('is guest without a shell', () => {
    user = null
    expect(currentUserId()).toBeNull()
  })
})
