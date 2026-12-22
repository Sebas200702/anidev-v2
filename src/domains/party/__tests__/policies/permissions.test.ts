import { describe, expect, it } from 'vitest'
import { DEFAULT_ROLE_PERMISSIONS, PARTY_PERMISSIONS } from '@party/constants'
import { countOverrides, resolvePermissions } from '@party/policies/permissions'

const room = DEFAULT_ROLE_PERMISSIONS

describe('resolvePermissions', () => {
  it('gives the host everything, whatever the room or the overrides say', () => {
    const none = { dj: [], listener: [] }
    expect(resolvePermissions('host', none, { play: false })).toEqual(
      PARTY_PERMISSIONS
    )
  })

  it('starts a DJ with everything and a listener with adding only', () => {
    expect(resolvePermissions('dj', room)).toEqual(PARTY_PERMISSIONS)
    expect(resolvePermissions('listener', room)).toEqual(['add'])
  })

  it('applies one person’s changes on top of the role, both ways', () => {
    expect(
      resolvePermissions('listener', room, { add: false, skip: true })
    ).toEqual(['skip'])
  })

  it('ignores a stored name that is not a permission', () => {
    const odd = { dj: [], listener: ['add', 'fly'] } as never
    expect(resolvePermissions('listener', odd)).toEqual(['add'])
  })
})

describe('countOverrides', () => {
  it('counts only what differs from the role', () => {
    expect(countOverrides('listener', room, { add: true, skip: true })).toBe(1)
    expect(countOverrides('listener', room, {})).toBe(0)
    expect(countOverrides('host', room, { add: false })).toBe(0)
  })
})
