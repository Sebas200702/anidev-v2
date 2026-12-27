import { readSettings } from '@scripts/news/worker/settings'
import { runWorker } from '@scripts/news/worker/loop'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const MIN = 60_000
const done = { results: [], stopped: null }

const start = (compose = vi.fn(async (): Promise<unknown> => done), o = {}) => {
  const stop = new AbortController()
  const log = vi.fn()
  const exit = runWorker({
    compose: compose as never,
    withLock: async (work) => ({ ran: true, value: await work() }),
    log,
    signal: stop.signal,
    once: false,
    intervalMs: 30 * MIN,
    limit: 5,
    ...o,
  })
  return { compose, stop, log, exit }
}

const tick = (ms: number) => vi.advanceTimersByTimeAsync(ms)

describe('news worker', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('runs a round each interval with the limit', async () => {
    const w = start()
    await tick(0)
    expect(w.compose).toHaveBeenCalledWith({ limit: 5 })
    await tick(30 * MIN - 1)
    expect(w.compose).toHaveBeenCalledTimes(1)
    await tick(1)
    expect(w.compose).toHaveBeenCalledTimes(2)
    w.stop.abort()
    expect(await w.exit).toBe(0)
  })

  it('skips the round when the lock is held', async () => {
    const w = start(undefined, { withLock: async () => ({ ran: false }) })
    await tick(30 * MIN)
    expect(w.compose).not.toHaveBeenCalled()
    w.stop.abort()
    expect(await w.exit).toBe(0)
  })

  it('waits longer after each failure, at most 2 hours', async () => {
    const compose = vi.fn(async () => {
      throw new TypeError('secret article text')
    })
    const w = start(compose)
    await tick(0)
    for (const [i, wait] of [60, 120, 120].entries()) {
      await tick(wait * MIN - 1)
      expect(compose).toHaveBeenCalledTimes(i + 1)
      await tick(1)
      expect(compose).toHaveBeenCalledTimes(i + 2)
    }
    expect(JSON.stringify(w.log.mock.calls)).not.toContain('secret')
    w.stop.abort()
  })

  it('waits for the next interval when the quota is exhausted', async () => {
    const w = start(vi.fn(async () => ({ results: [], stopped: 'quota' })))
    await tick(30 * MIN - 1)
    expect(w.compose).toHaveBeenCalledTimes(1)
    await tick(1)
    expect(w.compose).toHaveBeenCalledTimes(2)
    w.stop.abort()
  })

  it('lets a running round finish after the stop signal', async () => {
    let finish = () => {}
    const w = start(vi.fn(() => new Promise((r) => (finish = () => r(done)))))
    const ended = vi.fn()
    w.exit.then(ended)
    await tick(0)
    w.stop.abort()
    await tick(59_000)
    expect(ended).not.toHaveBeenCalled()
    finish()
    await tick(0)
    expect(ended).toHaveBeenCalledWith(0)
  })

  it('gives up on a running round 60 s after the stop signal', async () => {
    const w = start(vi.fn(() => new Promise(() => {})))
    await tick(0)
    w.stop.abort()
    await tick(60_000)
    expect(await w.exit).toBe(1)
  })

  it('--once exits 0 on success and 1 on failure', async () => {
    const ok = start(undefined, { once: true })
    expect(await ok.exit).toBe(0)
    const bad = start(
      vi.fn(async () => {
        throw new Error('x')
      }),
      { once: true }
    )
    expect(await bad.exit).toBe(1)
  })

  it('reads interval and limit with defaults and a floor', () => {
    expect(readSettings({})).toEqual({ intervalMs: 30 * MIN, limit: 5 })
    expect(
      readSettings({
        NEWS_WORKER_INTERVAL_MINUTES: '1',
        NEWS_WORKER_LIMIT: '8',
      })
    ).toEqual({ intervalMs: 5 * MIN, limit: 8 })
    expect(
      readSettings({
        NEWS_WORKER_INTERVAL_MINUTES: 'x',
        NEWS_WORKER_LIMIT: '0',
      })
    ).toEqual({ intervalMs: 30 * MIN, limit: 5 })
  })
})
