/**
 * Unit tests for the cross-user source failure memory.
 *
 * @module domains/streaming/__tests__/cache/source-health
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { incr, expire, exec, mget, set } = vi.hoisted(() => {
  const incr = vi.fn()
  const expire = vi.fn()
  const exec = vi.fn()
  return { incr, expire, exec, mget: vi.fn(), set: vi.fn() }
})
vi.mock('@lib/cache/client', () => {
  const pipeline = { incr, expire, exec }
  incr.mockReturnValue(pipeline)
  expire.mockReturnValue(pipeline)
  return { redis: { pipeline: () => pipeline, mget, set } }
})

const store = await import('@streaming/cache/source-health')

beforeEach(() => {
  vi.clearAllMocks()
})

describe('markSourceFailed', () => {
  it('INCRs src-fail:<episode>:<source> and sets the 1800s TTL only when new', async () => {
    exec.mockResolvedValue([])
    await store.markSourceFailed(9, '9.sun.sub')
    expect(incr).toHaveBeenCalledWith('src-fail:9:9.sun.sub')
    expect(expire).toHaveBeenCalledWith('src-fail:9:9.sun.sub', 1800, 'NX')
    expect(exec).toHaveBeenCalledOnce()
  })

  it('never throws when Dragonfly fails', async () => {
    exec.mockRejectedValue(new Error('down'))
    await expect(
      store.markSourceFailed(9, '9.sun.sub')
    ).resolves.toBeUndefined()
  })
})

describe('claimFailureReport', () => {
  it('claims rl:stream-fail-seen:<ip>:<source> with SET EX 1800 NX', async () => {
    set.mockResolvedValue('OK')
    expect(await store.claimFailureReport('1.2.3.4', '9.sun.sub')).toBe(true)
    expect(set).toHaveBeenCalledWith(
      'rl:stream-fail-seen:1.2.3.4:9.sun.sub',
      '1',
      'EX',
      1800,
      'NX'
    )
  })

  it('returns false when the same ip already reported the source', async () => {
    set.mockResolvedValue(null)
    expect(await store.claimFailureReport('1.2.3.4', '9.sun.sub')).toBe(false)
  })

  it('fails open (true) when Dragonfly fails', async () => {
    set.mockRejectedValue(new Error('down'))
    expect(await store.claimFailureReport('1.2.3.4', '9.sun.sub')).toBe(true)
  })
})

describe('getFailureCounts', () => {
  it('reads all keys with one MGET and keeps only failing sources', async () => {
    mget.mockResolvedValue(['2', null, '1'])
    const counts = await store.getFailureCounts(9, [
      '9.sun.sub',
      '9.bee.sub',
      '9.hop.sub',
    ])
    expect(mget).toHaveBeenCalledWith([
      'src-fail:9:9.sun.sub',
      'src-fail:9:9.bee.sub',
      'src-fail:9:9.hop.sub',
    ])
    expect(counts).toEqual(
      new Map([
        ['9.sun.sub', 2],
        ['9.hop.sub', 1],
      ])
    )
  })

  it('returns empty counts without a query for no sources', async () => {
    expect((await store.getFailureCounts(9, [])).size).toBe(0)
    expect(mget).not.toHaveBeenCalled()
  })

  it('fails open with empty counts when Dragonfly fails', async () => {
    mget.mockRejectedValue(new Error('down'))
    expect((await store.getFailureCounts(9, ['9.sun.sub'])).size).toBe(0)
  })
})
