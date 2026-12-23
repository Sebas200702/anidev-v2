/**
 * @module domains/party/__tests__/services/presence-service.test
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const repository = vi.hoisted(() => ({ touchAll: vi.fn() }))
vi.mock('@party/repositories/member', () => ({
  memberSeenRepository: repository,
}))

import {
  confirmPresence,
  mutePresence,
  watchPresence,
} from '@party/services/presence'

const BEAT = 30_000
const ana = { roomId: 1, userId: 'ana' }
const leo = { roomId: 1, userId: 'leo' }
let stops: (() => void)[] = []
const open = (seat: typeof ana) => {
  const close = vi.fn()
  const stop = watchPresence(seat, () => {
    close()
    stop()
  })
  stops.push(stop)
  return { close, stop }
}

beforeEach(() => {
  vi.useFakeTimers()
  repository.touchAll.mockReset().mockImplementation(async (all) => all)
})
afterEach(() => {
  for (const stop of stops) stop()
  stops = []
  vi.useRealTimers()
})

describe('party presence', () => {
  it('refreshes everybody with one write, two pages counting once', async () => {
    open(ana)
    open(ana)
    open(leo)
    await vi.advanceTimersByTimeAsync(BEAT)
    expect(repository.touchAll).toHaveBeenCalledTimes(1)
    expect(repository.touchAll.mock.calls[0]?.[0]).toHaveLength(2)
  })

  it('stops writing once nobody has a stream', async () => {
    open(ana).stop()
    await vi.advanceTimersByTimeAsync(BEAT * 3)
    expect(repository.touchAll).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('ends the streams of people who are no longer inside', async () => {
    const [stays, goes] = [open(ana), open(leo)]
    repository.touchAll.mockResolvedValue([ana])
    await vi.advanceTimersByTimeAsync(BEAT)
    expect(goes.close).toHaveBeenCalled()
    expect(stays.close).not.toHaveBeenCalled()
  })

  it('keeps every stream when the write fails', async () => {
    const { close } = open(ana)
    repository.touchAll.mockRejectedValueOnce(new Error('down'))
    await vi.advanceTimersByTimeAsync(BEAT * 2)
    expect(close).not.toHaveBeenCalled()
    expect(repository.touchAll).toHaveBeenCalledTimes(2)
  })

  it('no longer counts the page that said it was closing', async () => {
    open(ana)
    mutePresence(ana)
    await vi.advanceTimersByTimeAsync(BEAT)
    expect(repository.touchAll).not.toHaveBeenCalled()
    // Back after a reload.
    open(ana)
    await vi.advanceTimersByTimeAsync(BEAT)
    expect(repository.touchAll).toHaveBeenCalledTimes(1)
  })

  it('still counts the other page when one of two closes', async () => {
    open(ana)
    open(ana)
    mutePresence(ana)
    await vi.advanceTimersByTimeAsync(BEAT)
    expect(repository.touchAll).toHaveBeenCalled()
  })

  it('ends a stream nobody confirms, and keeps one that is confirmed', async () => {
    const [silent, alive] = [open(ana), open(leo)]
    await vi.advanceTimersByTimeAsync(400_000)
    confirmPresence(leo)
    await vi.advanceTimersByTimeAsync(260_000)
    expect(silent.close).toHaveBeenCalled()
    expect(alive.close).not.toHaveBeenCalled()
  })
})
