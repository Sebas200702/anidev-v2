import { describe, expect, it } from 'vitest'
import { partyRoomPolicies } from '@party/policies/room'

describe('partyRoomPolicies.can', () => {
  it('lets the host do everything', () => {
    for (const action of [
      'controlPlayback',
      'editQueue',
      'changeRoles',
      'closeRoom',
    ] as const) {
      expect(partyRoomPolicies.can('host', action)).toBe(true)
    }
  })

  it('lets a dj drive playback and the queue but not manage the room', () => {
    expect(partyRoomPolicies.can('dj', 'controlPlayback')).toBe(true)
    expect(partyRoomPolicies.can('dj', 'editQueue')).toBe(true)
    expect(partyRoomPolicies.can('dj', 'changeRoles')).toBe(false)
    expect(partyRoomPolicies.can('dj', 'closeRoom')).toBe(false)
  })

  it('keeps a listener read-only', () => {
    for (const action of [
      'controlPlayback',
      'editQueue',
      'changeRoles',
      'closeRoom',
    ] as const) {
      expect(partyRoomPolicies.can('listener', action)).toBe(false)
    }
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
