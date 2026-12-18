/**
 * Tests for {@link createHostLimiter}: cap, FIFO order, queue timeout, abort.
 *
 * @module domains/media/__tests__/services/media-host-limiter
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createHostLimiter } from '@media/services/media-fetch/host-limiter'
import { UpstreamThrottledError } from '@media/errors'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('createHostLimiter', () => {
  it('caps concurrency at 2 per host and grants waiters in FIFO order', async () => {
    const limiter = createHostLimiter({ maxConcurrent: 2 })
    const order: string[] = []
    const take = (name: string) =>
      limiter.acquire('h').then((release) => {
        order.push(name)
        return release
      })

    const [r1] = await Promise.all([take('a'), take('b')])
    const c = take('c')
    const d = take('d')
    await Promise.resolve()
    expect(order).toEqual(['a', 'b'])

    r1()
    const rc = await c
    expect(order).toEqual(['a', 'b', 'c'])
    rc()
    await d
    expect(order).toEqual(['a', 'b', 'c', 'd'])
  })

  it('limits each host independently', async () => {
    const limiter = createHostLimiter({ maxConcurrent: 1 })
    await limiter.acquire('a')
    await expect(limiter.acquire('b')).resolves.toBeTypeOf('function')
  })

  it('ignores a second release call', async () => {
    const limiter = createHostLimiter({ maxConcurrent: 1 })
    const release = await limiter.acquire('h')
    release()
    release()
    await limiter.acquire('h')
    let granted = false
    void limiter.acquire('h').then(() => {
      granted = true
    })
    await Promise.resolve()
    expect(granted).toBe(false)
  })

  it('fails a queued request as throttled after the queue timeout', async () => {
    const limiter = createHostLimiter({
      maxConcurrent: 1,
      queueTimeoutMs: 10_000,
    })
    await limiter.acquire('h')
    const waiting = limiter.acquire('h')
    const assertion = expect(waiting).rejects.toBeInstanceOf(
      UpstreamThrottledError
    )
    await vi.advanceTimersByTimeAsync(10_000)
    await assertion
  })

  it('drops an aborted waiter without consuming a slot', async () => {
    const limiter = createHostLimiter({ maxConcurrent: 1 })
    const release = await limiter.acquire('h')
    const controller = new AbortController()
    const aborted = limiter.acquire('h', controller.signal)
    const next = limiter.acquire('h')
    const assertion = expect(aborted).rejects.toBeDefined()
    controller.abort()
    await assertion

    release()
    await expect(next).resolves.toBeTypeOf('function')
  })

  it('rejects at once when the signal is already aborted', async () => {
    const limiter = createHostLimiter()
    const controller = new AbortController()
    controller.abort()
    await expect(limiter.acquire('h', controller.signal)).rejects.toBeDefined()
  })
})
