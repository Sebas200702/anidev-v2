/**
 * @module domains/party/__tests__/session/runtime-stream.test
 */
import { joinParty, leaveParty } from '@party/session/runtime'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import type { StreamHandlers } from '@party/session/stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  callParty: vi.fn(),
  syncClock: vi.fn(),
  feedEvent: vi.fn(),
  openStream: vi.fn(),
}))

vi.mock('@party/session/api', () => ({ callParty: m.callParty }))
vi.mock('@party/session/clock', () => ({ syncClock: m.syncClock }))
vi.mock('@party/session/feed', () => ({ feedEvent: m.feedEvent }))
vi.mock('@party/session/memory', () => ({
  forgetRoom: vi.fn(),
  rememberRoom: vi.fn(),
}))
vi.mock('@party/session/player-room', () => ({ createPlayerRoom: () => ({}) }))
vi.mock('@party/session/stream', () => ({ openStream: m.openStream }))
vi.mock('@party/session/timers', () => ({ startTimers: () => [] }))
vi.mock('@player/services/room-session', () => ({
  enterRoom: vi.fn(),
  leaveRoom: vi.fn(),
}))
vi.mock('@utils/ensure-session', () => ({ ensureSession: vi.fn() }))

const ok = (data: unknown = null) => ({ isOk: true, status: 200, data })
const glance = (change: Record<string, unknown> = {}) => ({
  isActive: true,
  viewer: { role: 'listener', isRemoved: false },
  ...change,
})
const state = () => partySessionStore.getState()
let handlers: StreamHandlers
let opens = 0

beforeEach(async () => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  opens = 0
  partySessionStore.setState({ ...NO_SESSION })
  m.callParty.mockResolvedValue(ok({ userId: 'me' }))
  m.openStream.mockImplementation((_code, h: StreamHandlers) => {
    handlers = h
    opens++
    return vi.fn()
  })
  await joinParty('ROOM1')
})

afterEach(() => {
  leaveParty()
  vi.useRealTimers()
})

describe('stream handlers', () => {
  it('goes live and syncs the clock only after reconnecting', () => {
    m.syncClock.mockClear()
    handlers.onLive()
    expect(state().connection).toBe('live')
    expect(m.syncClock).not.toHaveBeenCalled()
    partySessionStore.setState({ connection: 'reconnecting' })
    handlers.onLive()
    expect(m.syncClock).toHaveBeenCalledTimes(1)
  })

  it('feeds events and finishes when one ends the session', () => {
    const event = { type: 'x' } as never
    handlers.onEvent(event)
    expect(m.feedEvent).toHaveBeenCalledWith(event)
    expect(state().code).toBe('ROOM1')
    m.feedEvent.mockImplementationOnce(() =>
      partySessionStore.setState({ ending: 'closed' })
    )
    handlers.onEvent(event)
    expect(state()).toMatchObject({ code: null, ending: 'closed' })
  })

  it('checks the seat when the stream drops and ends an inactive room', async () => {
    m.callParty.mockResolvedValue(ok(glance({ isActive: false })))
    handlers.onDropped()
    expect(state().connection).toBe('reconnecting')
    await vi.advanceTimersByTimeAsync(0)
    expect(state()).toMatchObject({ code: null, ending: 'idle' })
  })

  it('ends as removed when the seat was taken away', async () => {
    m.callParty.mockResolvedValue(
      ok(glance({ viewer: { role: 'listener', isRemoved: true } }))
    )
    handlers.onDropped()
    await vi.advanceTimersByTimeAsync(0)
    expect(state().ending).toBe('removed')
  })

  it('ends as idle on a 404', async () => {
    m.callParty.mockResolvedValue({ isOk: false, status: 404, data: null })
    handlers.onDropped()
    await vi.advanceTimersByTimeAsync(0)
    expect(state().ending).toBe('idle')
  })

  it('reconnects 3 s after a refusal when the seat is still fine', async () => {
    m.callParty.mockResolvedValue(ok(glance()))
    handlers.onRefused()
    await vi.advanceTimersByTimeAsync(0)
    expect(opens).toBe(1)
    await vi.advanceTimersByTimeAsync(3000)
    expect(opens).toBe(2)
  })

  it('sits down again when the seat was given up', async () => {
    m.callParty.mockResolvedValue(ok(glance({ viewer: { role: null } })))
    handlers.onRefused()
    await vi.advanceTimersByTimeAsync(3000)
    expect(m.callParty).toHaveBeenCalledWith('POST', '/ROOM1/join', {})
    expect(opens).toBe(2)
  })

  it('leaves when sitting down again is refused', async () => {
    m.callParty
      .mockResolvedValueOnce(ok(glance({ viewer: { role: null } })))
      .mockResolvedValueOnce({ isOk: false, status: 403, data: null })
    handlers.onRefused()
    await vi.advanceTimersByTimeAsync(3000)
    expect(state()).toMatchObject({ code: null, ending: 'left' })
    expect(opens).toBe(1)
  })

  it('ignores answers that arrive after leaving the room', async () => {
    let resolve: (value: unknown) => void = () => {}
    m.callParty.mockReturnValue(new Promise((r) => (resolve = r)))
    handlers.onRefused()
    leaveParty()
    resolve(ok(glance({ isActive: false })))
    await vi.advanceTimersByTimeAsync(5000)
    expect(state().ending).toBeNull()
    expect(opens).toBe(1)
  })
})
