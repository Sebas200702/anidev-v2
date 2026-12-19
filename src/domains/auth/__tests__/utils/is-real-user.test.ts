/**
 * Tests for the account gates that tell a real account from an anonymous
 * session.
 *
 * @module domains/auth/__tests__/utils/is-real-user
 */
import { describe, expect, it } from 'vitest'
import { isRealUser } from '@auth/utils/is-real-user'
import { requireAuthSession, requireRealUser } from '@auth/utils'

const real = { id: 'u1', isAnonymous: false }
const anonymous = { id: 'a1', isAnonymous: true }

describe('isRealUser', () => {
  it('is true for an account, also when the flag was never stored', () => {
    expect(isRealUser(real)).toBe(true)
    expect(isRealUser({ id: 'u2', isAnonymous: null })).toBe(true)
    expect(isRealUser({ id: 'u3' })).toBe(true)
  })

  it('is false for an anonymous user and for no user', () => {
    expect(isRealUser(anonymous)).toBe(false)
    expect(isRealUser(null)).toBe(false)
    expect(isRealUser(undefined)).toBe(false)
  })
})

describe('requireRealUser', () => {
  it('returns the id of an account', () => {
    expect(requireRealUser({ user: real as never })).toBe('u1')
  })

  it('rejects an anonymous session with the auth-required error', () => {
    expect(() => requireRealUser({ user: anonymous as never })).toThrow(
      expect.objectContaining({ code: 'AUTH_REQUIRED' })
    )
  })

  it('rejects a missing session', () => {
    expect(() => requireRealUser({ user: null })).toThrow(
      expect.objectContaining({ code: 'AUTH_REQUIRED' })
    )
  })
})

describe('requireAuthSession', () => {
  it('keeps accepting anonymous sessions for the write endpoints', () => {
    expect(requireAuthSession({ user: anonymous as never })).toBe('a1')
  })
})
