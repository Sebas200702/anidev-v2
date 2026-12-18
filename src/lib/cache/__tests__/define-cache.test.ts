/**
 * Tests for {@link defineCache}.
 *
 * @module lib/cache/__tests__/define-cache
 * @remarks
 * Pins the key layout to the legacy literals and the delegation to the cache primitives
 * (same TTLs, same `:stale` key). The primitives are mocked; `withCache`/`withStaleCache` are real.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

const { cacheGet, cacheSet } = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))
vi.mock('@lib/cache/cache-primitives', () => ({ cacheGet, cacheSet }))

const { defineCache } = await import('@lib/cache/define-cache')
const { CacheTtl } = await import('@lib/cache/ttl')

const versioned = defineCache<string[]>({
  prefix: 'anime:staff',
  version: 'animeStaff',
  ttl: CacheTtl.Long,
})
const unversioned = defineCache<string[]>({
  prefix: 'anime:related',
  ttl: CacheTtl.Medium,
})
const custom = defineCache<string, [kind: string, id: number]>({
  key: (kind, id) => `x:${kind}:${id}`,
  ttl: CacheTtl.Short,
  staleTtl: CacheTtl.Long,
})

beforeEach(() => {
  vi.clearAllMocks()
  cacheGet.mockResolvedValue(null)
})

describe('defineCache keys', () => {
  it('builds <prefix>:v<version>:<id> from CACHE_VERSIONS', () => {
    expect(versioned.key(5114)).toBe('anime:staff:v2:5114')
  })

  it('omits the version segment when none is given', () => {
    expect(unversioned.key(5114)).toBe('anime:related:5114')
  })

  it('uses a custom key builder verbatim', () => {
    expect(custom.key('a', 7)).toBe('x:a:7')
  })

  it('derives the stale key by appending :stale', () => {
    expect(versioned.staleKey(1)).toBe('anime:staff:v2:1:stale')
  })
})

describe('defineCache get/set', () => {
  it('reads the built key', async () => {
    cacheGet.mockResolvedValue(['a'])
    await expect(versioned.get(1)).resolves.toEqual(['a'])
    expect(cacheGet).toHaveBeenCalledWith('anime:staff:v2:1')
  })

  it('writes the value with the configured ttl', async () => {
    await versioned.set(1, ['a'])
    expect(cacheSet).toHaveBeenCalledWith('anime:staff:v2:1', ['a'], {
      ttlSeconds: CacheTtl.Long,
    })
  })

  it('splits key arguments from the value for multi-part keys', async () => {
    await custom.set('a', 7, 'v')
    expect(cacheSet).toHaveBeenCalledWith('x:a:7', 'v', {
      ttlSeconds: CacheTtl.Short,
    })
  })
})

describe('defineCache wrap', () => {
  it('returns the cached value without computing', async () => {
    cacheGet.mockResolvedValue(['hit'])
    const compute = vi.fn()
    await expect(versioned.wrap(1, compute)).resolves.toEqual(['hit'])
    expect(compute).not.toHaveBeenCalled()
  })

  it('computes on a miss and stores with the ttl', async () => {
    await expect(unversioned.wrap(1, async () => ['c'])).resolves.toEqual(['c'])
    expect(cacheSet).toHaveBeenCalledWith('anime:related:1', ['c'], {
      ttlSeconds: CacheTtl.Medium,
    })
  })
})

describe('defineCache wrapStale', () => {
  it('writes both the fresh key and the stale key with the Stale ttl', async () => {
    const result = await versioned.wrapStale(1, async () => ['c'])
    expect(result).toEqual({ value: ['c'], isStale: false })
    expect(cacheSet).toHaveBeenCalledWith('anime:staff:v2:1', ['c'], {
      ttlSeconds: CacheTtl.Long,
    })
    expect(cacheSet).toHaveBeenCalledWith('anime:staff:v2:1:stale', ['c'], {
      ttlSeconds: CacheTtl.Stale,
    })
  })

  it('honours a custom staleTtl', async () => {
    await custom.wrapStale('a', 7, async () => 'v')
    expect(cacheSet).toHaveBeenCalledWith('x:a:7:stale', 'v', {
      ttlSeconds: CacheTtl.Long,
    })
  })

  it('serves the :stale snapshot when compute fails with an InfraError', async () => {
    cacheGet.mockImplementation(async (key: string) =>
      key.endsWith(':stale') ? ['old'] : null
    )
    const result = await versioned.wrapStale(1, async () => {
      throw new InfraError(ErrorCodes.DB_ERROR, 'db down')
    })
    expect(cacheGet).toHaveBeenCalledWith('anime:staff:v2:1:stale')
    expect(result).toEqual({ value: ['old'], isStale: true })
  })
})

describe('defineCache with({ schema, shouldCache })', () => {
  const schema = {
    safeParse: (v: unknown) => ({ success: Array.isArray(v) }),
  }

  it('treats a schema-invalid cached entry as a miss and recomputes', async () => {
    cacheGet.mockResolvedValue('bad')
    const compute = vi.fn(async () => ['c'])
    await expect(versioned.with({ schema }).wrap(1, compute)).resolves.toEqual([
      'c',
    ])
    expect(compute).toHaveBeenCalledOnce()
  })

  it('serves a schema-valid cached entry without computing', async () => {
    cacheGet.mockResolvedValue(['hit'])
    const compute = vi.fn()
    await expect(
      versioned.with({ schema }).wrapStale(1, compute)
    ).resolves.toEqual({ value: ['hit'], isStale: false })
    expect(compute).not.toHaveBeenCalled()
  })

  it('does not store a schema-invalid computed value', async () => {
    await versioned.with({ schema }).wrap(1, async () => 'bad' as never)
    expect(cacheSet).not.toHaveBeenCalled()
  })

  it('skips both writes when shouldCache returns false', async () => {
    const result = await versioned
      .with({ shouldCache: () => false })
      .wrapStale(1, async () => ['c'])
    expect(result).toEqual({ value: ['c'], isStale: false })
    expect(cacheSet).not.toHaveBeenCalled()
  })

  it('skips the write of wrap when shouldCache returns false', async () => {
    await versioned
      .with({ shouldCache: () => false })
      .wrap(1, async () => ['c'])
    expect(cacheSet).not.toHaveBeenCalled()
  })

  it('still stores when shouldCache returns true', async () => {
    await versioned.with({ shouldCache: () => true }).wrap(1, async () => ['c'])
    expect(cacheSet).toHaveBeenCalledOnce()
  })
})
