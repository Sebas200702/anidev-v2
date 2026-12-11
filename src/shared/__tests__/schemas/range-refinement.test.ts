/**
 * Unit tests for the shared `min ≤ max` query refinement.
 *
 * @module shared/__tests__/schemas/range-refinement
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { refineRange } from '@shared/schemas/range-refinement'

const schema = z
  .object({ yearFrom: z.number().optional(), yearTo: z.number().optional() })
  .superRefine((value, context) =>
    refineRange(value, context, 'yearFrom', 'yearTo')
  )

describe('refineRange', () => {
  it('accepts an ordered, equal or open range', () => {
    expect(schema.safeParse({ yearFrom: 2000, yearTo: 2012 }).success).toBe(
      true
    )
    expect(schema.safeParse({ yearFrom: 2012, yearTo: 2012 }).success).toBe(
      true
    )
    expect(schema.safeParse({ yearFrom: 2020 }).success).toBe(true)
  })

  it('flags the lower bound when it exceeds the upper one', () => {
    const parsed = schema.safeParse({ yearFrom: 2020, yearTo: 2010 })

    expect(parsed.success).toBe(false)
    expect(parsed.error?.issues[0]).toMatchObject({
      path: ['yearFrom'],
      message: 'yearFrom must be less than or equal to yearTo',
    })
  })
})
