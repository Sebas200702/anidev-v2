/**
 * @module domains/party/__tests__/session/timers.test
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ callParty: vi.fn(), syncClock: vi.fn() }))
vi.mock('@party/session/api', () => ({ callParty: mocks.callParty }))
vi.mock('@party/session/clock', () => ({ syncClock: mocks.syncClock }))
vi.mock('@party/session/asks', () => ({ countWaiting: () => vi.fn() }))
vi.mock('@party/session/line-up', () => ({ startLineUp: () => vi.fn() }))
vi.mock('@party/session/say-ready', () => ({ startSayingReady: () => vi.fn() }))
vi.mock('@party/session/sync-loop', () => ({ startSyncLoop: () => vi.fn() }))

import { partySessionStore } from '@party/session/store'
import { startTimers } from '@party/session/timers'

const MINUTE = 60_000
let stops: (() => void)[] = []

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('window', {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })
  mocks.callParty.mockReset()
  mocks.syncClock.mockReset()
  stops = startTimers('ABCD2345')
})
afterEach(() => {
  for (const stop of stops) stop()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('keeping the seat', () => {
  it('hardly asks anything while the stream is open', async () => {
    partySessionStore.setState({ connection: 'live' })
    await vi.advanceTimersByTimeAsync(20 * MINUTE)
    expect(mocks.callParty.mock.calls.length).toBeGreaterThanOrEqual(4)
    expect(mocks.callParty.mock.calls.length).toBeLessThanOrEqual(5)
    expect(mocks.syncClock).toHaveBeenCalledTimes(1)
  })

  it('keeps the seat by hand while the stream is down', async () => {
    partySessionStore.setState({ connection: 'reconnecting' })
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(mocks.callParty).toHaveBeenCalledTimes(2)
    expect(mocks.callParty).toHaveBeenCalledWith('POST', '/ABCD2345/heartbeat')
  })
})
