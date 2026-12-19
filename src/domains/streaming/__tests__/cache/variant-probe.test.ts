/**
 * Unit tests for the per-source variant probe cache.
 *
 * @module domains/streaming/__tests__/cache/variant-probe
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { get, set, warn } = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  warn: vi.fn(),
}))
vi.mock('@lib/cache/client', () => ({ redis: { get, set } }))
vi.mock('@utils/logger-util', () => ({ logger: { warn } }))

const { getProbeResult, setProbeResult } = await import(
  '@streaming/cache/variant-probe'
)

const URL_A = 'https://cdn.example/hls/720/index.m3u8?token=a'
const BASE = 'https://cdn.example/hls/720/index.m3u8'

beforeEach(() => {
  vi.clearAllMocks()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('setProbeResult', () => {
  it('stores heights under the origin+path base with the long TTL', async () => {
    await setProbeResult('7.sun.sub', URL_A, [1080, 480])
    expect(set).toHaveBeenCalledWith(
      'variant-probe:7.sun.sub',
      JSON.stringify({ base: BASE, heights: [1080, 480] }),
      'EX',
      7 * 24 * 60 * 60
    )
  })

  it('stores "no siblings" with a short TTL', async () => {
    await setProbeResult('7.sun.sub', URL_A, [])
    const ttl = set.mock.calls[0]?.[3]
    expect(ttl).toBeGreaterThanOrEqual(600)
    expect(ttl).toBeLessThanOrEqual(3600)
  })

  it('never throws when Redis fails', async () => {
    set.mockRejectedValue(new Error('down'))
    await expect(
      setProbeResult('7.sun.sub', URL_A, [720])
    ).resolves.toBeUndefined()
  })
})

describe('getProbeResult', () => {
  it('hits for the same origin+path with another query (rotated token)', async () => {
    get.mockResolvedValue(JSON.stringify({ base: BASE, heights: [1080] }))
    expect(
      await getProbeResult(
        '7.sun.sub',
        'https://cdn.example/hls/720/index.m3u8?token=b'
      )
    ).toEqual([1080])
  })

  it('treats another path or host as stale', async () => {
    get.mockResolvedValue(JSON.stringify({ base: BASE, heights: [1080] }))
    expect(
      await getProbeResult(
        '7.sun.sub',
        'https://cdn.example/hls/360/index.m3u8'
      )
    ).toBeUndefined()
    expect(
      await getProbeResult(
        '7.sun.sub',
        'https://other.example/hls/720/index.m3u8'
      )
    ).toBeUndefined()
  })

  it('returns undefined when nothing is cached', async () => {
    get.mockResolvedValue(null)
    expect(await getProbeResult('7.sun.sub', URL_A)).toBeUndefined()
  })

  it.each([
    ['malformed JSON', '{nope'],
    ['wrong shape', JSON.stringify({ base: BASE, heights: 'x' })],
    ['bad heights', JSON.stringify({ base: BASE, heights: [-1] })],
  ])('ignores %s', async (_name, raw) => {
    get.mockResolvedValue(raw)
    expect(await getProbeResult('7.sun.sub', URL_A)).toBeUndefined()
  })

  it('fails open when Redis throws', async () => {
    get.mockRejectedValue(new Error('down'))
    expect(await getProbeResult('7.sun.sub', URL_A)).toBeUndefined()
  })

  it('fails open when Redis is too slow', async () => {
    vi.useFakeTimers()
    get.mockReturnValue(new Promise(() => {}))
    const pending = getProbeResult('7.sun.sub', URL_A)
    await vi.advanceTimersByTimeAsync(1000)
    expect(await pending).toBeUndefined()
  })

  it('rate-limits the degraded warnings', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2030-01-01T00:00:00Z'))
    get.mockRejectedValue(new Error('down'))
    await getProbeResult('7.sun.sub', URL_A)
    await getProbeResult('7.sun.sub', URL_A)
    expect(warn).toHaveBeenCalledTimes(1)
    vi.setSystemTime(new Date('2030-01-01T01:00:00Z'))
    await getProbeResult('7.sun.sub', URL_A)
    expect(warn).toHaveBeenCalledTimes(2)
  })
})
