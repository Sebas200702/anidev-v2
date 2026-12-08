/**
 * Tests for music list page bounds.
 *
 * @module domains/music/__tests__/schemas/music-list-schema
 */
import { describe, expect, it } from 'vitest'
import { musicListRequestSchema } from '@music/schemas/music-list-schema'
import { getMusicSchema } from '@music/schemas/api-schema'

describe('musicListRequestSchema — page bound', () => {
  it('rejects page over 10000', () => {
    expect(
      musicListRequestSchema.safeParse({ query: { page: '10001' } }).success
    ).toBe(false)
  })

  it('accepts page at the boundary', () => {
    expect(
      musicListRequestSchema.safeParse({ query: { page: '10000' } }).success
    ).toBe(true)
  })
})

describe('musicListRequestSchema — type', () => {
  it.each(['OP', 'ED', 'UNK', 'opening', 'Ending', 'unknown', 'op', ' ED '])(
    'accepts the type %s',
    (type) => {
      expect(
        musicListRequestSchema.safeParse({ query: { type } }).success
      ).toBe(true)
    }
  )

  it.each(['invalid', 'remix', 'IN'])('rejects the type %s', (type) => {
    expect(musicListRequestSchema.safeParse({ query: { type } }).success).toBe(
      false
    )
  })

  it('accepts a missing or blank type', () => {
    expect(musicListRequestSchema.safeParse({ query: {} }).success).toBe(true)
    expect(
      musicListRequestSchema.safeParse({ query: { type: '  ' } }).success
    ).toBe(true)
  })
})

describe('getMusicSchema — id bounds (#150)', () => {
  const parse = (id: string) => getMusicSchema.safeParse({ params: { id } })

  it('accepts 1 and the int32 max', () => {
    expect(parse('1').success).toBe(true)
    expect(parse('2147483647').success).toBe(true)
  })

  it.each(['0', '00', '2147483648', '9999999999', 'abc'])(
    'rejects %s',
    (id) => {
      expect(parse(id).success).toBe(false)
    }
  )
})
