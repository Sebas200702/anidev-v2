/**
 * @module domains/party/__tests__/session/sync-loop-lead.test
 */
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { startSyncLoop } from '@party/session/sync-loop'
import { playerStore } from '@player/stores/use-player-store/store'
import type { PlaybackState } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createItem, createRoom } from './support'

const m = vi.hoisted(() => ({
  seek: vi.fn(),
  nudge: vi.fn(),
  position: 10,
}))

vi.mock('@player/services/coordinator', () => ({
  localControls: { seek: m.seek, nudge: m.nudge },
}))
vi.mock('@party/session/player-bridge', () => ({
  roomPosition: () => m.position,
}))

const START = 1_000_000
let clock = START
let stop: () => void

const setLocal = (position: number, wallClock: number) =>
  playerStore.setState({
    playback: {
      uid: 'a',
      status: 'playing',
      positionAt: { position, wallClock },
      rate: 1,
      isLoading: false,
    } as PlaybackState,
  } as Partial<ReturnType<typeof playerStore.getState>>)

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  clock = START
  partySessionStore.setState({
    ...createRoom({ items: { a: createItem('a', { kind: 'music' }) } }),
  })
})

afterEach(() => {
  stop()
  partySessionStore.setState({ ...NO_SESSION })
  vi.useRealTimers()
})

describe('sync loop after a join', () => {
  it('converges when every seek costs buffering time', () => {
    const BUFFER_S = 2
    const roomAt = () => 30 + (clock - START) / 1000
    let device = { from: 0, at: START, target: 0 }
    m.seek.mockImplementation((to: number) => {
      device = { from: to, at: clock, target: to }
    })
    // Where the device really is: it sits on the target while buffering.
    const devicePosition = () => {
      const played = Math.max(0, (clock - device.at) / 1000 - BUFFER_S)
      return device.target + played
    }
    stop = startSyncLoop(() => clock)
    for (let second = 0; second < 30; second++) {
      clock += 1000
      m.position = roomAt()
      const isBuffering = (clock - device.at) / 1000 < BUFFER_S
      // While buffering the media stops reporting: its last report is stale.
      setLocal(devicePosition(), isBuffering ? device.at : clock)
      vi.advanceTimersByTime(1000)
    }
    expect(m.seek.mock.calls.length).toBeLessThanOrEqual(3)
    expect(Math.abs(roomAt() - devicePosition())).toBeLessThanOrEqual(0.5)
  })

  it('does not seek while the local media is stalled', () => {
    stop = startSyncLoop(() => clock)
    m.position = 60
    setLocal(10, clock - 5000)
    clock += 1000
    vi.advanceTimersByTime(1000)
    expect(m.seek).not.toHaveBeenCalled()
    expect(partySessionStore.getState().isCatchingUp).toBe(true)
  })
})
