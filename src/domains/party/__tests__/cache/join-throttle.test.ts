import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const redis = vi.hoisted(() => ({
  eval: vi.fn(),
  get: vi.fn(),
  ttl: vi.fn(),
  del: vi.fn(),
}))
vi.mock('@lib/cache/client', () => ({ redis }))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

import { joinThrottle } from '@party/cache/join-throttle'

beforeEach(() => {
  for (const fn of Object.values(redis)) fn.mockReset()
})

describe('joinThrottle', () => {
  it('allows up to 5 attempts per user and blocks the 6th with the ttl', async () => {
    redis.eval.mockResolvedValueOnce([5, 800]).mockResolvedValueOnce([6, 700])

    expect(await joinThrottle.registerAttempt('C', 'u')).toEqual({
      blocked: false,
      retryAfter: 0,
      attempts: 5,
    })
    expect(await joinThrottle.registerAttempt('C', 'u')).toEqual({
      blocked: true,
      retryAfter: 700,
      attempts: 6,
    })
    expect(redis.eval.mock.calls[0]?.[2]).toBe('party:join-fail:user:C:u')
  })

  it('locks the room after 300 failures and reports the remaining ttl', async () => {
    redis.get.mockResolvedValueOnce('299').mockResolvedValueOnce('300')
    redis.ttl.mockResolvedValue(420)

    expect((await joinThrottle.checkRoom('C')).blocked).toBe(false)
    expect(await joinThrottle.checkRoom('C')).toEqual({
      blocked: true,
      retryAfter: 420,
    })
  })

  it('clears only the user counter on reset', async () => {
    await joinThrottle.reset('C', 'u')
    expect(redis.del).toHaveBeenCalledWith('party:join-fail:user:C:u')
  })

  it('fails open when Redis is down', async () => {
    redis.eval.mockRejectedValue(new Error('down'))
    redis.get.mockRejectedValue(new Error('down'))

    expect((await joinThrottle.registerAttempt('C', 'u')).blocked).toBe(false)
    expect((await joinThrottle.checkRoom('C')).blocked).toBe(false)
    await expect(joinThrottle.recordRoomFailure('C')).resolves.toBeUndefined()
  })
})
