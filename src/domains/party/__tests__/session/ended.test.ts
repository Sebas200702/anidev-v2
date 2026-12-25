/**
 * @module domains/party/__tests__/session/ended.test
 */
import { reportEnded } from '@party/session/ended'
import { partySessionStore } from '@party/session/store'
import { playerStore } from '@player/stores/use-player-store/store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createItem, createMember, createRoom } from './support'

const m = vi.hoisted(() => ({ sendCommand: vi.fn(), position: 0 }))

vi.mock('@party/session/commands', () => ({ sendCommand: m.sendCommand }))
vi.mock('@party/session/player-bridge', () => ({
  roomPosition: () => m.position,
}))

const setLength = (durationSeconds?: number) => {
  const { playback } = playerStore.getState()
  playerStore.setState({
    playback: { ...playback, uid: 'a', durationSeconds },
  } as never)
}

const room = (role: 'host' | 'listener', kind = 'trailer') =>
  partySessionStore.setState(
    createRoom({
      items: { a: createItem('a', { kind } as never) },
      order: ['a'],
      members: [createMember('me', { role })],
    })
  )

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
  setLength(1420)
  room('host')
})
afterEach(() => vi.useRealTimers())

describe('reportEnded', () => {
  it('stays quiet when this device ended but the room is at 131 s', () => {
    m.position = 131
    reportEnded('a')
    vi.advanceTimersByTime(2000)
    expect(m.sendCommand).not.toHaveBeenCalled()
  })

  it('reports at once when the room is at the end and may skip', () => {
    m.position = 1415
    reportEnded('a')
    expect(m.sendCommand).toHaveBeenCalledWith({
      type: 'next',
      payload: { endedUid: 'a' },
    })
  })

  it('reports after the patience when the room is at the end and may not skip', () => {
    room('listener')
    m.position = 1415
    reportEnded('a')
    expect(m.sendCommand).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1500)
    expect(m.sendCommand).toHaveBeenCalledTimes(1)
  })

  it('re-checks the room inside the delayed report', () => {
    room('listener')
    m.position = 1415
    reportEnded('a')
    m.position = 131
    vi.advanceTimersByTime(1500)
    expect(m.sendCommand).not.toHaveBeenCalled()
  })

  it('reports when no length is known', () => {
    setLength(undefined)
    m.position = 131
    reportEnded('a')
    expect(m.sendCommand).toHaveBeenCalledTimes(1)
  })

  it('reports when the room is paused', () => {
    const { playback } = createRoom()
    partySessionStore.setState({
      playback: { ...playback, status: 'paused' } as never,
    })
    m.position = 131
    reportEnded('a')
    expect(m.sendCommand).toHaveBeenCalledTimes(1)
  })

  it('does nothing for manga', () => {
    room('host', 'manga')
    m.position = 1415
    reportEnded('a')
    vi.advanceTimersByTime(2000)
    expect(m.sendCommand).not.toHaveBeenCalled()
  })
})
