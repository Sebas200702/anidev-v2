/**
 * @module domains/player/__tests__/services/room-session.test
 */
import { dispatch } from '@player/commands'
import {
  playbackControls,
  setActiveControls,
} from '@player/services/coordinator/controls'
import type { PlaybackControls } from '@player/services/coordinator/controls'
import {
  enterRoom,
  leaveRoom,
  type PlayerRoom,
  updateRoom,
} from '@player/services/room-session'
import { isInRoom, roomSessionStore } from '@player/services/room-session/store'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const item = (uid: string): MediaItem => ({
  uid,
  kind: 'trailer',
  resourceId: `trailer:${uid}`,
  title: uid,
  transition: { crossfadeSeconds: 0, autoAdvance: false },
  payload: { youtubeId: uid },
})

const createControls = (): PlaybackControls => ({
  play: vi.fn(),
  pause: vi.fn(),
  toggle: vi.fn(),
  seek: vi.fn(),
  setVolume: vi.fn(),
  setRate: vi.fn(),
  setCaptions: vi.fn(),
  retry: vi.fn(),
})

const createRoom = (): PlayerRoom => ({
  href: '/party/ABCDEFGH',
  controls: createControls(),
  transport: { send: vi.fn(), onRemote: () => () => {} },
  onItemEnded: vi.fn(),
})

describe('room session', () => {
  const local = createControls()
  beforeEach(() => {
    setActiveControls(local)
    dispatch({ type: 'playNow', item: item('mine') })
  })
  afterEach(() => {
    leaveRoom()
    dispatch({ type: 'clear' })
    vi.clearAllMocks()
  })

  it('sends shared actions to the room and keeps volume on the device', () => {
    const room = createRoom()
    enterRoom(room)
    playbackControls.pause()
    playbackControls.seek(12)
    playbackControls.setVolume(0.4)
    expect(room.controls.pause).toHaveBeenCalledOnce()
    expect(room.controls.seek).toHaveBeenCalledWith(12)
    expect(local.pause).not.toHaveBeenCalled()
    expect(local.setVolume).toHaveBeenCalledWith(0.4)
  })

  it('sends queue commands to the room without touching the local queue', () => {
    const room = createRoom()
    enterRoom(room)
    dispatch({ type: 'enqueue', item: item('theirs') })
    expect(room.transport.send).toHaveBeenCalledOnce()
    expect(playerStore.getState().queue.order).toEqual([])
  })

  it('gives the own queue back, paused, on leaving', () => {
    playerStore.setState((state) => ({
      playback: { ...state.playback, status: 'playing' },
    }))
    enterRoom(createRoom())
    expect(isInRoom()).toBe(true)
    leaveRoom()
    const { queue, playback } = playerStore.getState()
    expect(queue.order).toEqual(['mine'])
    expect(playback).toMatchObject({ uid: 'mine', status: 'paused' })
    expect(isInRoom()).toBe(false)
  })

  it('swapping rooms keeps the queue set aside the first time', () => {
    enterRoom(createRoom())
    enterRoom({ ...createRoom(), href: '/party/HGFEDCBA' })
    leaveRoom()
    expect(playerStore.getState().queue.order).toEqual(['mine'])
  })

  it('ignores details about a room that is not on', () => {
    updateRoom({ name: 'Late' })
    expect(roomSessionStore.getState().name).toBe('')
  })
})
