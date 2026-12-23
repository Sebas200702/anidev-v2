/**
 * @module server/__tests__/shutdown
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installShutdown } from '../shutdown'

describe('installShutdown', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  const fakeServer = (stopped: Promise<void>) => ({
    stop: vi.fn((force?: boolean) => (force ? Promise.resolve() : stopped)),
  })

  it('closes sockets first, then stops accepting and waits for requests', async () => {
    const order: string[] = []
    let finish: () => void = () => {}
    const server = fakeServer(
      new Promise<void>((resolve) => (finish = resolve))
    )
    server.stop.mockImplementation(() => {
      order.push('stop')
      return new Promise<void>((resolve) => (finish = resolve))
    })
    const stop = installShutdown(server as never, {
      onStop: () => order.push('sockets'),
    })
    const done = stop()
    expect(order).toEqual(['sockets', 'stop'])
    finish()
    await done
    expect(server.stop).not.toHaveBeenCalledWith(true)
  })

  it('forces the server down when streams outlive the grace period', async () => {
    const server = fakeServer(new Promise<void>(() => {}))
    installShutdown(server as never, { graceMs: 500 })().catch(() => {})
    await vi.advanceTimersByTimeAsync(500)
    expect(server.stop).toHaveBeenCalledWith(true)
  })

  it('is idempotent', () => {
    const server = fakeServer(Promise.resolve())
    const stop = installShutdown(server as never)
    void stop()
    void stop()
    expect(server.stop).toHaveBeenCalledTimes(1)
  })
})
