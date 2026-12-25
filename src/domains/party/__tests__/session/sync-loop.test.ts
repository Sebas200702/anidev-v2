/**
 * @module domains/party/__tests__/session/sync-loop.test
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

let clock = 1_000_000
let stop: () => void

const local = (change: Partial<PlaybackState> = {}): PlaybackState => ({
  uid: 'a',
  status: 'playing',
  positionAt: { position: 10, wallClock: clock },
  rate: 1,
  isLoading: false,
  ...change,
})
const setLocal = (change: Partial<PlaybackState> = {}) =>
  playerStore.setState({
    playback: local(change),
  } as Partial<ReturnType<typeof playerStore.getState>>)
const tick = () => vi.advanceTimersByTime(1000)

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  m.position = 10
  clock = 1_000_000
  partySessionStore.setState({
    ...createRoom({ items: { a: createItem('a', { kind: 'music' }) } }),
  })
  setLocal()
  stop = startSyncLoop(() => clock)
})

afterEach(() => {
  stop()
  partySessionStore.setState({ ...NO_SESSION })
  vi.useRealTimers()
})

describe('startSyncLoop', () => {
  it('does nothing while on the room second', () => {
    tick()
    expect(m.seek).not.toHaveBeenCalled()
    expect(m.nudge).not.toHaveBeenCalled()
    expect(partySessionStore.getState().isCatchingUp).toBe(false)
  })

  it('nudges faster when slightly behind and says it is catching up', () => {
    m.position = 10.4
    tick()
    expect(m.nudge).toHaveBeenCalledWith(1.03)
    expect(partySessionStore.getState().isCatchingUp).toBe(true)
  })

  it('restores the room speed once settled after a nudge', () => {
    m.position = 10.4
    tick()
    m.position = 10
    tick()
    expect(m.nudge).toHaveBeenLastCalledWith(1)
  })

  it('seeks to the room position on a big gap, then rests 4 s', () => {
    m.position = 30
    tick()
    expect(m.seek).toHaveBeenCalledWith(30)
    clock += 1000
    tick()
    expect(m.seek).toHaveBeenCalledTimes(1)
    clock += 4000
    setLocal() // the media keeps reporting, so it is not stalled
    tick()
    expect(m.seek).toHaveBeenCalledTimes(2)
  })

  it('drops a running nudge before seeking', () => {
    m.position = 10.4
    tick()
    m.position = 40
    tick()
    expect(m.nudge).toHaveBeenLastCalledWith(1)
    expect(m.seek).toHaveBeenCalledWith(40)
  })

  it('does not nudge trailers, so a gap under a second is left alone', () => {
    partySessionStore.setState({
      items: { a: createItem('a', { kind: 'trailer' }) },
    })
    m.position = 10.8
    tick()
    expect(m.nudge).not.toHaveBeenCalled()
    expect(m.seek).not.toHaveBeenCalled()
  })
})
