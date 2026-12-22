import {
  findProblems,
  readRoomForm,
} from '@party/components/create-room/read-form'
import { DEFAULT_ROLE_PERMISSIONS } from '@party/constants'
import { createPartyRoomRequestSchema } from '@party/schemas'
import { describe, expect, it } from 'vitest'

const form = (values: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries(values)) data.set(name, value)
  return data
}

describe('readRoomForm', () => {
  it('builds a body the API takes, password only where it applies', () => {
    const open = readRoomForm(form({ name: '  Club ', password: 'leftover' }))
    expect(open).toEqual({
      name: 'Club',
      accessType: 'public',
      rolePermissions: DEFAULT_ROLE_PERMISSIONS,
      chatMode: 'everyone',
    })
    const locked = readRoomForm(
      form({
        name: 'Club',
        accessType: 'password',
        password: 'long enough',
        chatMode: 'off',
        'listener.skip': 'allow',
        'dj.rate': 'block',
      })
    )
    expect(locked.rolePermissions.listener.skip).toBe('allow')
    expect(locked.rolePermissions.dj.rate).toBe('block')
    for (const body of [open, locked])
      expect(createPartyRoomRequestSchema.safeParse({ body }).error).toBe(
        undefined
      )
  })
})

it('says what is missing', () => {
  expect(findProblems(readRoomForm(form({ name: ' ' })))).toHaveProperty('name')
  const short = form({ name: 'a', accessType: 'password', password: 'short' })
  expect(findProblems(readRoomForm(short))).toHaveProperty('password')
  expect(findProblems(readRoomForm(form({ name: 'a' })))).toEqual({})
})
