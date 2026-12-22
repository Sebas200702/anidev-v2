import { describe, expect, it, vi } from 'vitest'

vi.mock('@db/client', () => ({ db: {} }))

import { PUBLIC_PARTY_ROOM_COLUMNS } from '@party/repositories/room'

describe('PUBLIC_PARTY_ROOM_COLUMNS', () => {
  it('never exposes the password hash', () => {
    expect(Object.keys(PUBLIC_PARTY_ROOM_COLUMNS)).not.toContain('passwordHash')
  })

  it('exposes what a client needs to render and join a room', () => {
    expect(Object.keys(PUBLIC_PARTY_ROOM_COLUMNS).sort()).toEqual(
      [
        'accessType',
        'chatMode',
        'code',
        'createdAt',
        'isActive',
        'name',
        'ownerId',
        'revision',
        'rolePermissions',
      ].sort()
    )
  })

  it('does not leak the internal serial id', () => {
    expect(Object.keys(PUBLIC_PARTY_ROOM_COLUMNS)).not.toContain('id')
  })
})
