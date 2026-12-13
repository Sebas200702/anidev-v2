import { describe, expect, it } from 'vitest'
import { generateRoomCode } from '@party/utils/room-code'
import {
  hashRoomPassword,
  verifyRoomPassword,
} from '@party/utils/room-password'
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from '@party/constants'

describe('generateRoomCode', () => {
  it('returns a code of the configured length using only the alphabet', () => {
    const pattern = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`)
    for (let attempt = 0; attempt < 200; attempt++) {
      expect(generateRoomCode()).toMatch(pattern)
    }
  })

  it('does not repeat across many draws', () => {
    const codes = new Set(Array.from({ length: 2000 }, generateRoomCode))
    expect(codes.size).toBe(2000)
  })

  it('never uses visually ambiguous characters', () => {
    expect(ROOM_CODE_ALPHABET).not.toMatch(/[01OIL]/)
  })
})

describe('room password hashing', () => {
  it('never stores the plain password', async () => {
    const hash = await hashRoomPassword('correct horse')
    expect(hash).not.toContain('correct horse')
  })

  it('verifies the right password and rejects a wrong one', async () => {
    const hash = await hashRoomPassword('correct horse')
    expect(await verifyRoomPassword('correct horse', hash)).toBe(true)
    expect(await verifyRoomPassword('wrong horse', hash)).toBe(false)
  })

  it('salts: the same password hashes differently each time', async () => {
    const [first, second] = await Promise.all([
      hashRoomPassword('same'),
      hashRoomPassword('same'),
    ])
    expect(first).not.toBe(second)
  })
})
