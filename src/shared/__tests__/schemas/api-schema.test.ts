import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { createApiResponseSchema } from '@shared/schemas/api-schema'

describe('createApiResponseSchema', () => {
  const itemSchema = z.object({ id: z.number() })
  const responseSchema = createApiResponseSchema(itemSchema)

  it('accepts a valid 2xx response with non-null data', () => {
    expect(
      responseSchema.safeParse({ data: { id: 1 }, status: 200, meta: {} })
        .success
    ).toBe(true)
  })

  it('rejects a 2xx response with null data when dataSchema is not nullable', () => {
    const result = responseSchema.safeParse({
      data: null,
      status: 200,
      meta: {},
    })
    expect(result.success).toBe(false)
  })

  it('accepts a 4xx/5xx error envelope with null data', () => {
    expect(
      responseSchema.safeParse({
        data: null,
        status: 404,
        error: 'Not found',
        code: 'ANIME_NOT_FOUND',
      }).success
    ).toBe(true)
  })

  it('allows null data on 200 when dataSchema itself is nullable', () => {
    const nullableResponseSchema = createApiResponseSchema(
      itemSchema.nullable()
    )
    expect(
      nullableResponseSchema.safeParse({ data: null, status: 200, meta: {} })
        .success
    ).toBe(true)
  })
})
