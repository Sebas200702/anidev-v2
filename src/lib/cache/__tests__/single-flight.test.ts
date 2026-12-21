/**
 * Tests for {@link singleFlight}.
 *
 * @module lib/cache/__tests__/single-flight
 */
import { describe, expect, it, vi } from 'vitest'
import { singleFlight } from '@lib/cache/single-flight'

const deferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('singleFlight', () => {
  it('runs fn once and shares the result with concurrent callers', async () => {
    const gate = deferred<string>()
    const fn = vi.fn(() => gate.promise)

    const calls = [
      singleFlight('a', fn),
      singleFlight('a', fn),
      singleFlight('a', fn),
    ]
    gate.resolve('done')

    await expect(Promise.all(calls)).resolves.toEqual(['done', 'done', 'done'])
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('shares a rejection with every concurrent caller', async () => {
    const gate = deferred<string>()
    const fn = vi.fn(() => gate.promise)

    const calls = [singleFlight('b', fn), singleFlight('b', fn)]
    const settled = Promise.allSettled(calls)
    gate.reject(new Error('boom'))

    const results = await settled
    expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected'])
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('frees the key once settled, so a later call runs again', async () => {
    const fn = vi.fn().mockResolvedValueOnce('one').mockResolvedValueOnce('two')

    await expect(singleFlight('c', fn)).resolves.toBe('one')
    await expect(singleFlight('c', fn)).resolves.toBe('two')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('frees the key after a rejection', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error('x'))
      .mockResolvedValue('ok')

    await expect(singleFlight('d', fn)).rejects.toThrow('x')
    await expect(singleFlight('d', fn)).resolves.toBe('ok')
  })

  it('runs distinct keys separately', async () => {
    const fn = vi.fn(async () => 'v')

    await Promise.all([singleFlight('e1', fn), singleFlight('e2', fn)])
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('turns a synchronous throw into a rejection and frees the key', async () => {
    const fn = vi.fn(() => {
      throw new Error('sync')
    })

    await expect(singleFlight('f', fn)).rejects.toThrow('sync')
    await expect(singleFlight('f', async () => 'later')).resolves.toBe('later')
  })
})
