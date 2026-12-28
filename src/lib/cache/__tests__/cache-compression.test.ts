import { beforeEach, describe, expect, it, vi } from 'vitest'

const store = new Map<string, string>()
vi.mock('@lib/cache/client', () => ({
  redis: {
    get: vi.fn(async (key: string) => store.get(key) ?? null),
    set: vi.fn(async (key: string, value: string) => store.set(key, value)),
  },
}))
vi.mock('@config/env', () => ({
  env: { APP_BASE_URL: 'http://x', LOG_LEVEL: 'silent' },
}))

import { cacheGet, cacheSet } from '@lib/cache/cache-primitives'
import { CacheTtl } from '@lib/cache/ttl'

const big = Array.from({ length: 2000 }, (_, id) => ({
  id,
  name: 'モンキー・D・ルフィ',
  url: `http://x/character/${id}`,
}))
const stored = () => [...store.values()][0]
const write = (key: string, value: unknown) =>
  cacheSet(key, value, { ttlSeconds: CacheTtl.Short })

describe('cache compression', () => {
  beforeEach(() => store.clear())

  it.each([
    'anime:characters:v4:21',
    'anime:characters:v4:21:stale',
    'manga:full:v3:13',
  ])('round-trips a large value of %s smaller', async (key) => {
    await write(key, big)
    expect(stored().startsWith('zstd:')).toBe(true)
    expect(stored().length).toBeLessThan(JSON.stringify(big).length / 3)
    await expect(cacheGet(key)).resolves.toEqual(big)
  })

  it('keeps small values and other keys plain', async () => {
    await write('anime:characters:v4:1', [{ id: 1 }])
    expect(stored()).toBe('[{"id":1}]')
    store.clear()
    await write('anime:full:v7:21', big)
    expect(stored()).toBe(JSON.stringify(big))
  })

  it('reads a plain value written by an older build', async () => {
    store.set('manga:full:v3:13|http://x', JSON.stringify(big))
    await expect(cacheGet('manga:full:v3:13')).resolves.toEqual(big)
  })

  it('treats a corrupt compressed value as a miss', async () => {
    store.set('manga:full:v3:13|http://x', 'zstd:bm90IHpzdGQ=')
    await expect(cacheGet('manga:full:v3:13')).resolves.toBeNull()
  })

  // What a container without this code does with a compressed value.
  it('cannot be parsed as data by an older reader', async () => {
    await write('manga:full:v3:13', big)
    expect(() => JSON.parse(stored())).toThrow(SyntaxError)
  })
})
