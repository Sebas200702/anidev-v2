import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { INT32_MAX } from '@shared/schemas/constants'
import {
  int32IdSchema,
  queryBoolean,
  queryNumber,
} from '@shared/schemas/query-schema'

describe('queryNumber', () => {
  const optional = queryNumber(z.coerce.number().min(0).max(10).optional())
  const withDefault = queryNumber(z.coerce.number().int().min(1).default(1))

  it('treats blank strings as undefined, not 0', () => {
    expect(optional.parse('')).toBeUndefined()
    expect(optional.parse('   ')).toBeUndefined()
    expect(withDefault.parse('')).toBe(1)
  })

  it('still coerces numeric text and rejects junk', () => {
    expect(optional.parse('7.5')).toBe(7.5)
    expect(withDefault.parse('3')).toBe(3)
    expect(optional.safeParse('abc').success).toBe(false)
    expect(withDefault.safeParse('0').success).toBe(false)
  })
})

describe('queryBoolean', () => {
  const schema = queryBoolean()

  it.each([
    ['true', true],
    ['1', true],
    ['false', false],
    ['0', false],
    ['FALSE', false],
  ])('parses %s', (input, expected) => {
    expect(schema.parse(input)).toBe(expected)
  })

  it('treats blank/undefined as undefined and rejects other text', () => {
    expect(schema.parse('')).toBeUndefined()
    expect(schema.parse(undefined)).toBeUndefined()
    expect(schema.safeParse('yes').success).toBe(false)
  })
})

describe('int32IdSchema', () => {
  it('accepts ids up to the int32 cap', () => {
    expect(int32IdSchema.parse('42')).toBe(42)
    expect(int32IdSchema.parse(String(INT32_MAX))).toBe(INT32_MAX)
  })

  it('rejects zero, negatives, fractions and overflow', () => {
    for (const bad of ['0', '-1', '1.5', String(INT32_MAX + 1), '9999999999']) {
      expect(int32IdSchema.safeParse(bad).success).toBe(false)
    }
  })
})
