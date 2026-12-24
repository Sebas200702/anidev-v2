/**
 * @module domains/party/__tests__/components/read-status.test
 */
import { readStatus } from '@party/components/RoomHeader/read-status'
import type { PartySessionState } from '@party/session'
import { describe, expect, it } from 'vitest'

const read = (change: Partial<PartySessionState>) =>
  readStatus({ connection: 'live', ...change } as PartySessionState)

describe('readStatus', () => {
  it('does not claim to be in sync when this device stopped', () => {
    expect(read({ isHeld: true })).toBe('held')
    expect(read({ isHeld: false })).toBe('synced')
    expect(read({ isCatchingUp: true })).toBe('catching')
  })

  it('puts the connection and the end of the room first', () => {
    expect(read({ isHeld: true, connection: 'reconnecting' })).toBe(
      'reconnecting'
    )
    expect(read({ isHeld: true, ending: 'host' })).toBeUndefined()
  })
})
