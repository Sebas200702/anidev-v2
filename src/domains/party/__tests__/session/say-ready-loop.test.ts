/**
 * @module domains/party/__tests__/session/say-ready-loop.test
 */
import { startSayingReady } from '@party/session/say-ready'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { playerStore } from '@player/stores/use-player-store/store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createItem, createRoom } from './support'

const m = vi.hoisted(() => ({ callParty: vi.fn(), seek: vi.fn() }))

vi.mock('@party/session/api', () => ({ callParty: m.callParty }))
vi.mock('@player/services/coordinator', () => ({
  localControls: { seek: m.seek },
}))

let stop: () => void

const loadingRoom = (position: number) => ({
  ...createRoom({ items: { a: createItem('a') } }),
  playback: {
    uid: 'a',
    status: 'loading' as const,
    positionAt: { position, wallClock: 500 },
    rate: 1,
  },
})
const setLocal = (position: number, isLoading = false) =>
  playerStore.setState({
    playback: {
      uid: 'a',
      status: 'paused',
      positionAt: { position, wallClock: 0 },
      rate: 1,
      isLoading,
    },
  } as Partial<ReturnType<typeof playerStore.getState>>)

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  partySessionStore.setState({ ...NO_SESSION })
})

afterEach(() => {
  stop()
  partySessionStore.setState({ ...NO_SESSION })
  vi.useRealTimers()
})

describe('startSayingReady', () => {
  it('tells the room once when loaded at the right second', () => {
    setLocal(0)
    stop = startSayingReady()
    partySessionStore.setState(loadingRoom(0))
    expect(m.callParty).toHaveBeenCalledWith('POST', '/ABCDEFGH/ready', {
      uid: 'a',
    })
    partySessionStore.setState({ revision: 9 })
    expect(m.callParty).toHaveBeenCalledTimes(1)
  })

  it('says nothing while this device is not ready', () => {
    setLocal(0, true)
    stop = startSayingReady()
    partySessionStore.setState(loadingRoom(0))
    expect(m.callParty).not.toHaveBeenCalled()
    setLocal(0)
    expect(m.callParty).toHaveBeenCalledTimes(1)
  })

  it('says it again every 2 s in case the room waits for somebody slower', () => {
    setLocal(0)
    stop = startSayingReady()
    partySessionStore.setState(loadingRoom(0))
    vi.advanceTimersByTime(2000)
    expect(m.callParty).toHaveBeenCalledTimes(2)
  })

  it('moves to where the room begins first, then says ready', () => {
    setLocal(0)
    stop = startSayingReady()
    partySessionStore.setState(loadingRoom(30))
    expect(m.seek).toHaveBeenCalledWith(30)
    expect(m.callParty).not.toHaveBeenCalled()
    vi.advanceTimersByTime(2000)
    expect(m.seek).toHaveBeenCalledTimes(1)
    expect(m.callParty).toHaveBeenCalledTimes(1)
  })

  it('does not move for manga, which has no position', () => {
    setLocal(0)
    stop = startSayingReady()
    partySessionStore.setState({
      ...loadingRoom(30),
      items: { a: createItem('a', { kind: 'manga' }) },
    })
    expect(m.seek).not.toHaveBeenCalled()
    expect(m.callParty).toHaveBeenCalledTimes(1)
  })

  it('does not hold the room for a version for ever', () => {
    setLocal(0)
    stop = startSayingReady()
    partySessionStore.setState({
      ...loadingRoom(0),
      userId: 'ari',
      items: { a: createItem('a', { kind: 'episode' }) },
    })
    vi.advanceTimersByTime(4000)
    expect(m.callParty).not.toHaveBeenCalled()
    vi.advanceTimersByTime(2000)
    expect(m.callParty).toHaveBeenCalledTimes(1)
  })

  it('stops watching and repeating when stopped', () => {
    setLocal(0)
    stop = startSayingReady()
    stop()
    partySessionStore.setState(loadingRoom(0))
    vi.advanceTimersByTime(4000)
    expect(m.callParty).not.toHaveBeenCalled()
  })
})
