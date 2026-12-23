import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const mocks = vi.hoisted(() => ({
  idle: { closeIdle: vi.fn() },
  findStale: vi.fn(),
  depart: vi.fn(),
  playback: { clear: vi.fn() },
  queue: { clear: vi.fn() },
  broadcast: vi.fn(),
  redis: { set: vi.fn() },
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

vi.mock('@party/repositories/room', () => ({
  roomIdleRepository: mocks.idle,
}))
vi.mock('@party/repositories/member', () => ({
  memberStaleRepository: { findStale: mocks.findStale },
}))
vi.mock('@party/services/departure', async (original) => ({
  ...(await original<typeof import('@party/services/departure')>()),
  departMember: mocks.depart,
}))
vi.mock('@party/cache/playback-state', () => ({
  playbackStateStore: mocks.playback,
}))
vi.mock('@party/cache/queue-state', () => ({ queueStateStore: mocks.queue }))
vi.mock('@party/services/room-broadcast', () => ({
  broadcast: mocks.broadcast,
}))
vi.mock('@lib/cache', () => ({ redis: mocks.redis }))
vi.mock('@utils/logger-util', () => ({ logger: mocks.logger }))

import {
  ROOM_IDLE_CLOSE_SECONDS,
  SWEEP_INTERVAL_SECONDS,
  SWEEP_START_DELAY_MS,
} from '@party/constants'
import {
  ensurePartySweeper,
  stopPartySweeper,
  sweepIdleRooms,
} from '@party/services/sweeper'

beforeEach(() => {
  vi.useFakeTimers()
  mocks.idle.closeIdle.mockReset().mockResolvedValue([])
  mocks.findStale.mockReset().mockResolvedValue([])
  mocks.depart.mockReset().mockResolvedValue(undefined)
  mocks.playback.clear.mockReset().mockResolvedValue(undefined)
  mocks.queue.clear.mockReset().mockResolvedValue(undefined)
  mocks.broadcast.mockReset().mockResolvedValue(undefined)
  mocks.redis.set.mockReset().mockResolvedValue('OK')
  mocks.logger.warn.mockReset()
})

afterEach(() => {
  stopPartySweeper()
  vi.useRealTimers()
})

describe('sweepIdleRooms', () => {
  it('closes rooms idle past the window, clears their state and announces it', async () => {
    mocks.idle.closeIdle.mockResolvedValue(['AAAA2222', 'BBBB3333'])

    const closed = await sweepIdleRooms()

    expect(closed).toEqual(['AAAA2222', 'BBBB3333'])
    expect(mocks.idle.closeIdle).toHaveBeenCalledWith(ROOM_IDLE_CLOSE_SECONDS)
    for (const code of closed) {
      expect(mocks.playback.clear).toHaveBeenCalledWith(code)
      expect(mocks.queue.clear).toHaveBeenCalledWith(code)
      expect(mocks.broadcast).toHaveBeenCalledWith(code, {
        type: 'closed',
        data: { reason: 'idle' },
      })
    }
  })

  it('takes out who went silent, and one failure spares nobody else', async () => {
    const gone = (userId: string) => ({ roomId: 1, code: 'AAAA2222', userId })
    mocks.findStale.mockResolvedValue([gone('mika'), gone('noa')])
    mocks.depart.mockRejectedValueOnce(new Error('db down'))

    await sweepIdleRooms()

    expect(mocks.depart).toHaveBeenLastCalledWith(
      { id: 1, code: 'AAAA2222' },
      'noa',
      true
    )
    expect(mocks.idle.closeIdle).toHaveBeenCalledOnce()
  })

  it('does nothing when another instance holds the sweep lock', async () => {
    mocks.redis.set.mockResolvedValue(null)

    expect(await sweepIdleRooms()).toEqual([])
    expect(mocks.idle.closeIdle).not.toHaveBeenCalled()
  })

  it('takes the lock atomically with a TTL shorter than the interval', async () => {
    await sweepIdleRooms()

    const [key, , mode, ttl, nx] = mocks.redis.set.mock.calls[0]
    expect(key).toBe('party:sweeper:lock')
    expect([mode, nx]).toEqual(['EX', 'NX'])
    expect(ttl).toBeLessThan(SWEEP_INTERVAL_SECONDS)
  })

  it('still announces the other rooms when clearing one fails', async () => {
    mocks.idle.closeIdle.mockResolvedValue(['AAAA2222', 'BBBB3333'])
    mocks.playback.clear.mockRejectedValueOnce(new Error('redis down'))

    await sweepIdleRooms()

    expect(mocks.broadcast).toHaveBeenCalledWith('BBBB3333', expect.anything())
    expect(mocks.logger.warn).toHaveBeenCalled()
  })

  it('never throws: a failing sweep is logged', async () => {
    mocks.idle.closeIdle.mockRejectedValue(new Error('db down'))

    await expect(sweepIdleRooms()).resolves.toEqual([])
    expect(mocks.logger.warn).toHaveBeenCalled()
  })
})

describe('ensurePartySweeper', () => {
  it('sweeps shortly after starting and then on every interval', async () => {
    ensurePartySweeper()

    await vi.advanceTimersByTimeAsync(SWEEP_START_DELAY_MS)
    expect(mocks.idle.closeIdle).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(SWEEP_INTERVAL_SECONDS * 1000)
    expect(mocks.idle.closeIdle).toHaveBeenCalledTimes(2)
  })

  it('is idempotent: calling it again does not start a second timer', async () => {
    ensurePartySweeper()
    ensurePartySweeper()
    ensurePartySweeper()

    await vi.advanceTimersByTimeAsync(SWEEP_START_DELAY_MS)

    expect(mocks.idle.closeIdle).toHaveBeenCalledTimes(1)
  })

  it('stops sweeping once stopped, and can start again', async () => {
    ensurePartySweeper()
    stopPartySweeper()
    await vi.advanceTimersByTimeAsync(SWEEP_START_DELAY_MS * 20)
    expect(mocks.idle.closeIdle).not.toHaveBeenCalled()

    ensurePartySweeper()
    await vi.advanceTimersByTimeAsync(SWEEP_START_DELAY_MS)
    expect(mocks.idle.closeIdle).toHaveBeenCalledTimes(1)
  })
})
