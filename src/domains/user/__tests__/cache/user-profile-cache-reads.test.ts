/**
 * Tests for the {@link userProfileCache} key and read/write delegation.
 *
 * @module domains/user/__tests__/cache/user-profile-cache-reads
 * @remarks
 * Covers the key format and delegation of `get`/`set` to the shared cache client. `@lib/cache/cache-primitives` is
 * mocked. Follows the repo TDD/unit-test layout.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

await vi.hoisted(() => import('@/test-utils/cache-spies-env'))
import { cacheGet, cacheSet } from '@/test-utils/cache-spies-env'

const { userProfileCache } = await import('@user/cache')

beforeEach(() => {
  vi.clearAllMocks()
})

describe('userProfileCache', () => {
  it('builds a user-scoped key', () => {
    expect(userProfileCache.key('bob')).toBe('user:profile:bob')
  })

  it('delegates get and set to the client', async () => {
    const key = userProfileCache.key('bob')
    await userProfileCache.get('bob')
    expect(cacheGet).toHaveBeenCalledWith(key)

    await userProfileCache.set('bob', { id: 'bob' } as never)
    expect(cacheSet).toHaveBeenCalledWith(
      key,
      { id: 'bob' },
      expect.objectContaining({ ttlSeconds: expect.any(Number) })
    )
  })
})
