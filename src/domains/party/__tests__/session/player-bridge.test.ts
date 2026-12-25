/**
 * @module domains/party/__tests__/session/player-bridge.test
 */
import { feedEvent } from '@party/session/feed'
import { roomControls, roomTransport } from '@party/session/actions'
import { setAway } from '@party/session/player-bridge'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import {
  type PlaybackControls,
  setActiveControls,
} from '@player/services/coordinator/controls'
import {
  enterRoom,
  leaveRoom,
  roomSessionStore,
} from '@player/services/room-session'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createItem, createMember } from './support'

vi.mock('@components/toaster', () => ({
  toast: vi.fn(() => 'id'),
  dismissToast: vi.fn(),
}))

const local = {
  play: vi.fn(),
  pause: vi.fn(),
  seek: vi.fn(),
  setRate: vi.fn(),
}
const playback = (uid: string, position: number, status = 'playing') => ({
  uid,
  status,
  positionAt: { position, wallClock: Date.now() },
  rate: 1,
})

describe('the room in the player', () => {
  beforeEach(async () => {
    // A page without a player of its own.
    vi.stubGlobal('document', { querySelector: () => null })
    vi.clearAllMocks()
    setActiveControls(local as unknown as PlaybackControls)
    partySessionStore.setState({
      ...NO_SESSION,
      code: 'ABCDEFGH',
      userId: 'me',
    })
    enterRoom({
      href: '/party/ABCDEFGH',
      controls: roomControls,
      transport: roomTransport,
      onItemEnded: vi.fn(),
      add: vi.fn(),
      setAway,
    })
    feedEvent({
      type: 'members',
      data: { action: 'snapshot', members: [createMember('me')] },
    })
    feedEvent({
      type: 'queue',
      revision: 3,
      data: { items: [createItem('a'), createItem('b')] },
    })
    feedEvent({ type: 'playback', revision: 3, data: playback('b', 40) })
    await Promise.resolve()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    leaveRoom()
    partySessionStore.setState(NO_SESSION)
    setActiveControls(undefined)
  })

  it('loads what the room is on, at its second', () => {
    const state = playerStore.getState()
    expect(selectCurrentItem(state)?.uid).toBe('b')
    expect(state.playback.status).toBe('loading')
    expect(state.playback.positionAt.position).toBeCloseTo(40, 0)
    expect(state.queue.order).toEqual(['a', 'b'])
  })

  it('holds a new item at its start until the room begins', () => {
    const start = playback('a', 0, 'loading')
    feedEvent({ type: 'playback', revision: 4, data: start })
    expect(playerStore.getState().playback).toMatchObject({
      uid: 'a',
      status: 'paused',
    })
    playerStore.setState((state) => ({
      playback: { ...state.playback, isLoading: false },
    }))
    feedEvent({ type: 'playback', revision: 5, data: playback('a', 0) })
    expect(local.play).toHaveBeenCalledOnce()
  })

  it('plays as soon as it can when the room began without this device', () => {
    feedEvent({
      type: 'playback',
      revision: 4,
      data: playback('a', 0, 'loading'),
    })
    playerStore.setState((state) => ({
      playback: { ...state.playback, isLoading: true },
    }))
    feedEvent({ type: 'playback', revision: 5, data: playback('a', 0) })
    expect(local.play).not.toHaveBeenCalled()
    expect(playerStore.getState().playback.status).toBe('loading')
  })

  it('tells what has to be asked for from what is off', () => {
    const { locked, off } = roomSessionStore.getState()
    expect(locked).toEqual(['play', 'skip', 'seek', 'rate'])
    expect(off).toEqual(['seek', 'rate'])
  })

  it('pauses and jumps with the room without loading again', () => {
    feedEvent({
      type: 'command',
      revision: 4,
      data: {
        id: 'x',
        actorId: 'noa',
        type: 'pause',
        playback: playback('b', 90, 'paused'),
      },
    })
    expect(local.seek).toHaveBeenCalledWith(90)
    expect(local.pause).toHaveBeenCalledOnce()
    expect(playerStore.getState().playback.uid).toBe('b')
  })

  it('empties the player when the queue runs out', () => {
    feedEvent({
      type: 'command',
      revision: 4,
      data: {
        id: 'x',
        actorId: 'noa',
        type: 'next',
        playback: { ...playback('b', 0, 'idle'), uid: null },
      },
    })
    const state = playerStore.getState()
    expect(selectCurrentItem(state)).toBeUndefined()
    expect(state.playback.status).toBe('idle')
    expect(state.queue.order).toEqual(['a', 'b'])
  })

  it('stops only this device while a page shows something else', () => {
    setAway(true)
    expect(local.pause).toHaveBeenCalledOnce()
    feedEvent({
      type: 'command',
      revision: 4,
      data: {
        id: 'x',
        actorId: 'noa',
        type: 'setCurrent',
        playback: playback('a', 0),
      },
    })
    expect(playerStore.getState().playback).toMatchObject({
      uid: 'a',
      status: 'paused',
    })
    feedEvent({
      type: 'command',
      revision: 5,
      data: {
        id: 'y',
        actorId: 'noa',
        type: 'seek',
        playback: playback('a', 60),
      },
    })
    expect(local.play).not.toHaveBeenCalled()
  })

  it("comes back at the room's second", () => {
    setAway(true)
    setAway(false)
    expect(local.seek).toHaveBeenCalledOnce()
    expect(local.play).toHaveBeenCalledOnce()
  })
})
