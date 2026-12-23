/**
 * @module domains/party/__tests__/session/commands-failures.test
 */
import { sendCommand } from '@party/session/commands'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoom } from './support'

const m = vi.hoisted(() => ({ callParty: vi.fn() }))
vi.mock('@party/session/api', () => ({ callParty: m.callParty }))

const reply = (change: Record<string, unknown> = {}) => ({
  isOk: true,
  status: 200,
  data: null,
  ...change,
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  partySessionStore.setState(createRoom())
})

afterEach(() => {
  vi.useRealTimers()
  partySessionStore.setState({ ...NO_SESSION })
})

describe('sendCommand failures', () => {
  it('stops after 6 tries', async () => {
    m.callParty.mockResolvedValue(
      reply({ isOk: false, status: 409, code: 'PARTY_COMMAND_IN_PROGRESS' })
    )
    const run = sendCommand({ type: 'play' })
    await vi.advanceTimersByTimeAsync(2000)
    await run
    expect(m.callParty).toHaveBeenCalledTimes(6)
  })

  it('shows what permission is missing on a late 403', async () => {
    m.callParty.mockResolvedValue(
      reply({ isOk: false, status: 403, details: { permission: 'remove' } })
    )
    await sendCommand({ type: 'remove', payload: { uid: 'a' } })
    expect(partySessionStore.getState().denied).toBe('remove')
  })

  it('does not mark a denial for other errors', async () => {
    m.callParty.mockResolvedValue(reply({ isOk: false, status: 500 }))
    await sendCommand({ type: 'play' })
    expect(partySessionStore.getState().denied).toBeNull()
  })
})
