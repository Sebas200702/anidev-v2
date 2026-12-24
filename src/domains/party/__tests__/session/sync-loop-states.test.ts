/**
 * @module domains/party/__tests__/session/sync-loop-states.test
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

describe('startSyncLoop states', () => {
  it('reports nothing to follow when the room is not playing', () => {
    partySessionStore.setState({ isCatchingUp: true, isHeld: true })
    partySessionStore.setState({
      playback: { ...createRoom().playback, status: 'paused' } as never,
    })
    tick()
    expect(partySessionStore.getState()).toMatchObject({
      isCatchingUp: false,
      isHeld: false,
    })
  })

  it('does not follow manga or another item', () => {
    m.position = 99
    partySessionStore.setState({
      items: { a: createItem('a', { kind: 'manga' }) },
    })
    tick()
    partySessionStore.setState({ items: { a: createItem('a') } })
    setLocal({ uid: 'z' })
    tick()
    expect(m.seek).not.toHaveBeenCalled()
  })

  it('shows catching up when the media stops reporting its second', () => {
    tick()
    expect(partySessionStore.getState().isCatchingUp).toBe(false)
    clock += 6000
    m.position = 16
    tick()
    expect(partySessionStore.getState().isCatchingUp).toBe(true)
  })

  it('shows catching up while this device loads', () => {
    setLocal({ status: 'loading' })
    tick()
    expect(partySessionStore.getState().isCatchingUp).toBe(true)
    setLocal({ status: 'paused', isLoading: true })
    tick()
    expect(partySessionStore.getState()).toMatchObject({
      isCatchingUp: true,
      isHeld: false,
    })
  })

  it('is held when the person paused here while the room plays', () => {
    setLocal({ status: 'paused' })
    tick()
    expect(partySessionStore.getState()).toMatchObject({
      isCatchingUp: false,
      isHeld: true,
    })
  })

  it('stops ticking when stopped', () => {
    stop()
    m.position = 50
    tick()
    expect(m.seek).not.toHaveBeenCalled()
  })
})
