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
