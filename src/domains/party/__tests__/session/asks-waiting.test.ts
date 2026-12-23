/**
 * @module domains/party/__tests__/session/asks-waiting.test
 */
import { countWaiting } from '@party/session/asks'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { afterEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({ updateRoom: vi.fn() }))
vi.mock('@player/services/room-session', () => ({
  updateRoom: m.updateRoom,
}))

afterEach(() => {
  vi.clearAllMocks()
  partySessionStore.setState({ ...NO_SESSION })
})

describe('countWaiting', () => {
  const ask = { id: '1', userId: 'noa', permissions: [], what: 'skip' }

  it('tells the player how many people wait', () => {
    const stop = countWaiting()
    partySessionStore.setState({ asks: [ask as never] })
    expect(m.updateRoom).toHaveBeenLastCalledWith({ waiting: 1 })
    partySessionStore.setState({ asks: [] })
    expect(m.updateRoom).toHaveBeenLastCalledWith({ waiting: 0 })
    stop()
  })

  it('stays quiet when something else changes, and once stopped', () => {
    const stop = countWaiting()
    partySessionStore.setState({ revision: 99 })
    expect(m.updateRoom).not.toHaveBeenCalled()
    stop()
    partySessionStore.setState({ asks: [ask as never] })
    expect(m.updateRoom).not.toHaveBeenCalled()
  })
})
