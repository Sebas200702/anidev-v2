import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const redis = vi.hoisted(() => ({ set: vi.fn(), eval: vi.fn() }))
vi.mock('@lib/cache', () => ({ redis }))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

import { ROOM_LOCK_RETRIES, ROOM_LOCK_TTL_MS } from '@party/constants'
import { withRoomLock } from '@party/cache/room-lock'

const KEY = 'party:room:ABCD2345:lock'

beforeEach(() => {
  vi.useFakeTimers()
  redis.set.mockReset().mockResolvedValue('OK')
  redis.eval.mockReset().mockResolvedValue(1)
})
afterEach(() => vi.useRealTimers())

describe('withRoomLock', () => {
  it('takes the lock atomically with a TTL and a random owner token', async () => {
    await withRoomLock('ABCD2345', async () => undefined)

    const [key, token, mode, ttl, nx] = redis.set.mock.calls[0]
    expect(key).toBe(KEY)
    expect(token).toMatch(/^[0-9a-f-]{36}$/)
    expect([mode, ttl, nx]).toEqual(['PX', ROOM_LOCK_TTL_MS, 'NX'])
  })

  it('returns what the work returns and releases only its own token', async () => {
    const result = await withRoomLock('ABCD2345', async () => 42)

    expect(result).toBe(42)
    const [script, keys, key, token] = redis.eval.mock.calls[0]
    expect(script).toContain('del')
    expect([keys, key]).toEqual([1, KEY])
    expect(token).toBe(redis.set.mock.calls[0][1])
  })

  it('releases the lock and rethrows when the work fails', async () => {
    await expect(
      withRoomLock('ABCD2345', async () => {
        throw new Error('boom')
      })
    ).rejects.toThrow('boom')
    expect(redis.eval).toHaveBeenCalledTimes(1)
  })

  it('waits and retries while another holder has the room', async () => {
    redis.set
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce('OK')
    const work = vi.fn().mockResolvedValue('done')

    const promise = withRoomLock('ABCD2345', work)
    await vi.advanceTimersByTimeAsync(1000)

    expect(await promise).toBe('done')
    expect(redis.set).toHaveBeenCalledTimes(3)
  })

  it('gives up with a retryable 409 and never runs the work', async () => {
    redis.set.mockResolvedValue(null)
    const work = vi.fn()

    const promise = withRoomLock('ABCD2345', work)
    const assertion = expect(promise).rejects.toMatchObject({
      code: 'PARTY_COMMAND_IN_PROGRESS',
    })
    await vi.advanceTimersByTimeAsync(5000)
    await assertion

    expect(work).not.toHaveBeenCalled()
    expect(redis.set).toHaveBeenCalledTimes(ROOM_LOCK_RETRIES)
    expect(redis.eval).not.toHaveBeenCalled()
  })

  it('surfaces Redis failures as a 503', async () => {
    redis.set.mockRejectedValue(new Error('down'))
    await expect(
      withRoomLock('ABCD2345', async () => undefined)
    ).rejects.toMatchObject({ code: 'CACHE_ERROR' })
  })

  it('does not fail the request when only the release fails', async () => {
    redis.eval.mockRejectedValue(new Error('down'))
    await expect(withRoomLock('ABCD2345', async () => 'ok')).resolves.toBe('ok')
  })
})
