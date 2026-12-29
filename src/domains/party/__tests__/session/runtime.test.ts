/**
 * @module domains/party/__tests__/session/runtime.test
 */
import { joinParty, leaveParty } from '@party/session/runtime'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  callParty: vi.fn(),
  syncClock: vi.fn(),
  feedEvent: vi.fn(),
  forgetRoom: vi.fn(),
  rememberRoom: vi.fn(),
  enterRoom: vi.fn(),
  leaveRoom: vi.fn(),
  ensureSession: vi.fn(),
  startTimers: vi.fn(),
  openStream: vi.fn(),
  close: vi.fn(),
  stopTimer: vi.fn(),
  askToSwitch: vi.fn(),
  settleDeparture: vi.fn(),
}))

vi.mock('@party/session/switch-room', () => ({
  askToSwitch: m.askToSwitch,
  settleDeparture: m.settleDeparture,
  stayPut: () => ({ isOk: false, status: 0, data: null, stayedIn: 'ROOM1' }),
}))

vi.mock('@party/session/api', () => ({ callParty: m.callParty }))
vi.mock('@party/session/clock', () => ({ syncClock: m.syncClock }))
vi.mock('@party/session/feed', () => ({ feedEvent: m.feedEvent }))
vi.mock('@party/session/memory', () => ({
  forgetRoom: m.forgetRoom,
  rememberRoom: m.rememberRoom,
}))
vi.mock('@party/session/player-room', () => ({
  createPlayerRoom: (code: string) => ({ code }),
}))
vi.mock('@party/session/stream', () => ({ openStream: m.openStream }))
vi.mock('@party/session/timers', () => ({ startTimers: m.startTimers }))
vi.mock('@player/services/room-session', () => ({
  enterRoom: m.enterRoom,
  leaveRoom: m.leaveRoom,
}))
vi.mock('@utils/ensure-session', () => ({
  ensureSession: m.ensureSession,
}))

const ok = (data: unknown = null) => ({ isOk: true, status: 200, data })
const fail = (status: number, data: unknown = null) => ({
  isOk: false,
  status,
  data,
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  partySessionStore.setState({ ...NO_SESSION })
  m.callParty.mockResolvedValue(ok({ userId: 'me' }))
  m.startTimers.mockReturnValue([m.stopTimer])
  m.openStream.mockReturnValue(m.close)
  m.askToSwitch.mockResolvedValue('leave')
  m.settleDeparture.mockResolvedValue(true)
})

afterEach(() => {
  leaveParty()
  vi.useRealTimers()
})

describe('joinParty', () => {
  it('enters the room with the id the server gave and starts the stream', async () => {
    const answer = await joinParty('ROOM1', 'pw')
    expect(answer.isOk).toBe(true)
    expect(m.callParty).toHaveBeenCalledWith('POST', '/ROOM1/join', {
      password: 'pw',
    })
    const state = partySessionStore.getState()
    expect(state).toMatchObject({
      code: 'ROOM1',
      userId: 'me',
      connection: 'connecting',
    })
    expect(m.rememberRoom).toHaveBeenCalledWith('ROOM1')
    expect(m.enterRoom).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'ROOM1' })
    )
    expect(m.syncClock).toHaveBeenCalled()
    expect(m.openStream).toHaveBeenCalledWith('ROOM1', expect.any(Object))
  })

  it('leaves everything as it was when the server refuses', async () => {
    m.callParty.mockResolvedValue(fail(403))
    const answer = await joinParty('ROOM1')
    expect(answer.status).toBe(403)
    expect(partySessionStore.getState().code).toBeNull()
    expect(m.enterRoom).not.toHaveBeenCalled()
  })

  it('does nothing when already in that room', async () => {
    await joinParty('ROOM1')
    m.callParty.mockClear()
    expect(await joinParty('ROOM1')).toMatchObject({ isOk: true })
    expect(m.callParty).not.toHaveBeenCalled()
  })

  it('has no userId when the server sends none', async () => {
    m.callParty.mockResolvedValue(ok())
    await joinParty('ROOM1')
    expect(partySessionStore.getState().userId).toBeNull()
  })

  it('leaves the previous room before joining another', async () => {
    await joinParty('ROOM1')
    await joinParty('ROOM2')
    expect(m.callParty).toHaveBeenCalledWith(
      'POST',
      '/ROOM1/leave',
      undefined,
      true
    )
    expect(partySessionStore.getState().code).toBe('ROOM2')
  })

  it('stays, asking the server nothing, when they say no', async () => {
    await joinParty('ROOM1')
    m.callParty.mockClear()
    m.askToSwitch.mockResolvedValueOnce(null)
    expect(await joinParty('ROOM2')).toMatchObject({ stayedIn: 'ROOM1' })
    expect(m.callParty).not.toHaveBeenCalled()
    expect(partySessionStore.getState().code).toBe('ROOM1')
  })

  it('does not ask again what was already answered', async () => {
    await joinParty('ROOM1')
    m.askToSwitch.mockClear()
    await joinParty('ROOM2', undefined, 'close')
    expect(m.askToSwitch).not.toHaveBeenCalled()
    expect(m.settleDeparture).toHaveBeenLastCalledWith('close')
  })

  it('keeps the old room when the new one refuses or it cannot close', async () => {
    await joinParty('ROOM1')
    m.settleDeparture.mockClear()
    m.callParty.mockResolvedValueOnce(fail(403))
    await joinParty('ROOM2', undefined, 'close')
    expect(m.settleDeparture).not.toHaveBeenCalled()
    m.settleDeparture.mockResolvedValueOnce(false)
    await joinParty('ROOM2', undefined, 'close')
    expect(partySessionStore.getState().code).toBe('ROOM1')
  })
})

describe('leaveParty', () => {
  it('tells the server, stops everything and clears the name', async () => {
    await joinParty('ROOM1')
    partySessionStore.setState({ name: 'Club' })
    leaveParty()
    expect(m.close).toHaveBeenCalled()
    expect(m.stopTimer).toHaveBeenCalled()
    expect(m.forgetRoom).toHaveBeenCalled()
    expect(m.leaveRoom).toHaveBeenCalled()
    expect(partySessionStore.getState()).toMatchObject({
      code: null,
      ending: null,
      name: '',
    })
  })

  it('is a no-op outside a room', () => {
    m.callParty.mockClear()
    leaveParty()
    expect(m.callParty).not.toHaveBeenCalled()
  })
})
