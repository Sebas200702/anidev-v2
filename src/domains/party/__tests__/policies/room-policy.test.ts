import { describe, expect, it } from 'vitest'
import { partyRoomPolicies } from '@party/policies/room'

describe('partyRoomPolicies.canManage', () => {
  it('is the host and nobody else', () => {
    expect(partyRoomPolicies.canManage('host')).toBe(true)
    expect(partyRoomPolicies.canManage('dj')).toBe(false)
    expect(partyRoomPolicies.canManage('listener')).toBe(false)
  })
})

describe('partyRoomPolicies.isJoinable', () => {
  it('accepts an active room and rejects a closed one', () => {
    expect(partyRoomPolicies.isJoinable({ isActive: true })).toBe(true)
    expect(partyRoomPolicies.isJoinable({ isActive: false })).toBe(false)
  })
})

describe('partyRoomPolicies.requiresPassword', () => {
  it('is true only for password rooms', () => {
    expect(partyRoomPolicies.requiresPassword({ accessType: 'password' })).toBe(
      true
    )
    expect(partyRoomPolicies.requiresPassword({ accessType: 'public' })).toBe(
      false
    )
    expect(partyRoomPolicies.requiresPassword({ accessType: 'invite' })).toBe(
      false
    )
  })
})

describe('partyRoomPolicies.isListed', () => {
  it('lists only active public rooms', () => {
    expect(
      partyRoomPolicies.isListed({ isActive: true, accessType: 'public' })
    ).toBe(true)
    expect(
      partyRoomPolicies.isListed({ isActive: true, accessType: 'invite' })
    ).toBe(false)
    expect(
      partyRoomPolicies.isListed({ isActive: true, accessType: 'password' })
    ).toBe(false)
    expect(
      partyRoomPolicies.isListed({ isActive: false, accessType: 'public' })
    ).toBe(false)
  })
})
