/**
 * Pins the literal keys and TTLs of the gallery and appearance caches.
 *
 * @module domains/user/__tests__/cache/user-cache-keys
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', REDIS_URL: 'redis://localhost:6379' },
}))

const { cacheGet, cacheSet, cacheDel } = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  cacheDel: vi.fn(),
}))
vi.mock('@lib/cache/cache-primitives', () => ({ cacheGet, cacheSet, cacheDel }))

import { CacheTtl } from '@lib/cache/config'
import { profileGalleryCache, userAppearanceCache } from '@user/cache'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('profileGalleryCache', () => {
  it('uses one global versioned key and the long TTL', async () => {
    expect(profileGalleryCache.key()).toBe('user:gallery:v1')
    await profileGalleryCache.set([])
    expect(cacheSet).toHaveBeenCalledWith('user:gallery:v1', [], {
      ttlSeconds: CacheTtl.Long,
    })
  })
})

describe('userAppearanceCache', () => {
  it('uses a versioned per-user key and the medium TTL', async () => {
    expect(userAppearanceCache.key('u1')).toBe('user:appearance:v3:u1')
    await userAppearanceCache.set('u1', {} as never)
    expect(cacheSet).toHaveBeenCalledWith(
      'user:appearance:v3:u1',
      {},
      {
        ttlSeconds: CacheTtl.Medium,
      }
    )
  })

  it('invalidates the same key', async () => {
    await userAppearanceCache.invalidate('u1')
    expect(cacheDel).toHaveBeenCalledWith('user:appearance:v3:u1')
  })
})
