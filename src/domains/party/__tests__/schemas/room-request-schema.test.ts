import { describe, expect, it } from 'vitest'
import {
  createPartyRoomRequestSchema,
  joinPartyRoomRequestSchema,
  listPartyRoomsRequestSchema,
  partyRoomRequestSchema,
  updatePartyMemberRequestSchema,
  updatePartyRoomRequestSchema,
} from '@party/schemas'

const create = (body: unknown) =>
  createPartyRoomRequestSchema.safeParse({ params: {}, query: {}, body })

describe('createPartyRoomRequestSchema', () => {
  it('defaults to a public room and trims the name', () => {
    const result = create({ name: '  Friday night  ' })
    expect(result.success && result.data.body).toEqual({
      name: 'Friday night',
      accessType: 'public',
    })
  })

  it('requires a password for, and only for, password rooms', () => {
    expect(create({ name: 'x', accessType: 'password' }).success).toBe(false)
    expect(create({ name: 'x', password: 'long-enough-pass' }).success).toBe(
      false
    )
    expect(
      create({
        name: 'x',
        accessType: 'password',
        password: 'long-enough-pass',
      }).success
    ).toBe(true)
  })

  it('rejects short passwords, empty names and unknown keys', () => {
    expect(
      create({ name: 'x', accessType: 'password', password: 'short' }).success
    ).toBe(false)
    expect(create({ name: '   ' }).success).toBe(false)
    expect(create({ name: 'x', isActive: true }).success).toBe(false)
  })

  it('rejects an unknown access type', () => {
    expect(create({ name: 'x', accessType: 'secret' }).success).toBe(false)
  })
})

describe('room code param', () => {
  const parse = (code: string) =>
    partyRoomRequestSchema.safeParse({ params: { code }, query: {} })

  it('normalizes case and surrounding spaces', () => {
    const result = parse(' abcd2345 ')
    expect(result.success && result.data.params.code).toBe('ABCD2345')
  })

  it('rejects wrong length and ambiguous characters', () => {
    expect(parse('ABCD234').success).toBe(false)
    expect(parse('ABCD23450').success).toBe(false)
    expect(parse('ABCD2O45').success).toBe(false)
  })
})

describe('listPartyRoomsRequestSchema', () => {
  const parse = (query: unknown) =>
    listPartyRoomsRequestSchema.safeParse({ params: {}, query })

  it('defaults the limit and caps it', () => {
    expect(parse({}).success && parse({}).data?.query.limit).toBe(20)
    expect(parse({ limit: '51' }).success).toBe(false)
    expect(parse({ limit: '0' }).success).toBe(false)
  })
})

describe('joinPartyRoomRequestSchema', () => {
  it('accepts no body, an empty body, or a password', () => {
    const parse = (body: unknown) =>
      joinPartyRoomRequestSchema.safeParse({
        params: { code: 'ABCD2345' },
        query: {},
        body,
      })
    expect(parse(undefined).success).toBe(true)
    expect(parse(null).success).toBe(true)
    expect(parse({ password: 'x' }).success).toBe(true)
    expect(parse({ role: 'host' }).success).toBe(false)
  })
})

describe('updatePartyMemberRequestSchema', () => {
  const parse = (body: unknown) =>
    updatePartyMemberRequestSchema.safeParse({
      params: { code: 'ABCD2345', userId: 'u1' },
      query: {},
      body,
    }).success

  it('only allows dj or listener, never host', () => {
    expect(parse({ role: 'dj' })).toBe(true)
    expect(parse({ role: 'listener' })).toBe(true)
    expect(parse({ role: 'host' })).toBe(false)
  })

  it('takes known permissions, on or off, and one change at a time', () => {
    expect(parse({ overrides: { skip: 'allow', add: 'ask' } })).toBe(true)
    expect(parse({ overrides: {} })).toBe(true)
    expect(parse({ overrides: { fly: 'allow' } })).toBe(false)
    expect(parse({ role: 'dj', overrides: {} })).toBe(false)
    expect(parse({})).toBe(false)
  })
})

describe('updatePartyRoomRequestSchema', () => {
  const parse = (rolePermissions: unknown) =>
    updatePartyRoomRequestSchema.safeParse({
      params: { code: 'ABCD2345' },
      query: {},
      body: { rolePermissions },
    })

  it('takes some permissions of one role alone', () => {
    const change = { listener: { skip: 'ask', add: 'block' } }
    const result = parse(change)
    expect(result.success && result.data.body.rolePermissions).toEqual(change)
  })

  it('rejects the host, unknown permissions and unknown levels', () => {
    expect(parse({ host: {} }).success).toBe(false)
    expect(parse({ dj: { closeRoom: 'allow' } }).success).toBe(false)
    expect(parse({ dj: { add: true } }).success).toBe(false)
  })
})
