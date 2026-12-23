/**
 * @module domains/party/__tests__/session/actions-routing.test
 */
// @vitest-environment happy-dom
import { roomControls } from '@party/session/actions'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoom } from './support'

const m = vi.hoisted(() => ({
  enqueue: vi.fn(),
  putOn: vi.fn(),
  resumeHere: vi.fn(),
  act: vi.fn(),
  request: vi.fn(),
  navigateTo: vi.fn(),
}))

vi.mock('@party/session/enqueue', () => ({
  enqueue: m.enqueue,
  putOn: m.putOn,
}))
vi.mock('@party/session/player-bridge', () => ({
  resumeHere: m.resumeHere,
}))
vi.mock('@party/session/request', () => ({
  act: m.act,
  request: m.request,
}))
vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: m.navigateTo,
}))

const playing = (extra: object = {}) =>
  partySessionStore.setState(createRoom(extra))

beforeEach(() => {
  vi.clearAllMocks()
  partySessionStore.setState({ ...NO_SESSION })
  window.history.pushState({}, '', '/anime/1')
})

describe('roomControls', () => {
  it('play sends a play, or resumes here when held, or waits when away', () => {
    partySessionStore.setState({ isAway: true })
    roomControls.play()
    expect(m.act).not.toHaveBeenCalled()
    partySessionStore.setState({ isAway: false, isHeld: true })
    roomControls.play()
    expect(m.resumeHere).toHaveBeenCalledTimes(1)
    partySessionStore.setState({ isHeld: false })
    roomControls.play()
    expect(m.act).toHaveBeenCalledWith('play', { type: 'play' })
  })

  it('toggle pauses what plays, resumes what is held, plays what is paused', () => {
    playing()
    roomControls.toggle()
    expect(m.act).toHaveBeenLastCalledWith('play', { type: 'pause' })
    partySessionStore.setState({ isHeld: true })
    roomControls.toggle()
    expect(m.resumeHere).toHaveBeenCalledTimes(1)
    partySessionStore.setState({
      isHeld: false,
      playback: { ...createRoom().playback, status: 'paused' } as never,
    })
    roomControls.toggle()
    expect(m.act).toHaveBeenLastCalledWith('play', { type: 'play' })
  })

  it('toggle does nothing while away', () => {
    playing({ isAway: true })
    roomControls.toggle()
    expect(m.act).not.toHaveBeenCalled()
  })

  it('seek never goes below zero', () => {
    roomControls.seek(-5)
    expect(m.act).toHaveBeenCalledWith('seek', {
      type: 'seek',
      payload: { position: 0 },
    })
  })
})
