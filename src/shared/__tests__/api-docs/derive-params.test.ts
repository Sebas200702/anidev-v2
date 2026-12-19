import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { deriveParams } from '@shared/content/api-docs/derive-params'
import { queryNumber } from '@shared/schemas/query-schema'

const request = (params: z.ZodType, query: z.ZodType) =>
  z.object({ params, query, body: z.unknown().optional() })

describe('deriveParams', () => {
  it('reads path params as required', () => {
    const schema = request(
      z.object({ malId: z.coerce.number().int().positive().max(100) }),
      z.object({}).optional().default({})
    )
    expect(deriveParams(schema)).toEqual([
      {
        name: 'malId',
        in: 'path',
        type: 'integer',
        required: true,
        constraints: '1 to 100',
      },
    ])
  })

  it('handles default, optional, preprocess and bounds', () => {
    const schema = request(
      z.object({}).optional().default({}),
      z.object({
        page: queryNumber(z.coerce.number().int().min(1).default(1)),
        limit: queryNumber(z.coerce.number().int().min(1).max(100).default(10)),
        year: queryNumber(z.coerce.number().int().min(1900).optional()),
        score: z.coerce.number().min(0).max(10).optional(),
      })
    )
    const byName = Object.fromEntries(
      deriveParams(schema).map((param) => [param.name, param])
    )
    expect(byName.page).toMatchObject({
      type: 'integer',
      required: false,
      defaultValue: '1',
      constraints: 'min 1',
    })
    expect(byName.limit).toMatchObject({
      defaultValue: '10',
      constraints: '1 to 100',
    })
    expect(byName.year).toMatchObject({
      required: false,
      constraints: 'min 1900',
    })
    expect(byName.score).toMatchObject({
      type: 'number',
      constraints: '0 to 10',
    })
    expect(byName.year.defaultValue).toBeUndefined()
  })

  it('handles strings, enums, unions and transforms', () => {
    const schema = request(
      z.object({}),
      z.object({
        q: z.string().trim().min(1).max(100),
        type: z.enum(['anime', 'manga']).default('anime'),
        sort: z.enum(['score', 'year']).optional(),
        genre: z.union([z.string(), z.array(z.string())]).optional(),
        name: z
          .string()
          .trim()
          .max(40)
          .transform((value) => value || undefined)
          .optional(),
      })
    )
    const byName = Object.fromEntries(
      deriveParams(schema).map((param) => [param.name, param])
    )
    expect(byName.q).toMatchObject({
      type: 'string',
      required: true,
      constraints: '1 to 100 chars',
    })
    expect(byName.type).toMatchObject({
      type: 'enum',
      options: ['anime', 'manga'],
      defaultValue: 'anime',
      required: false,
    })
    expect(byName.sort).toMatchObject({ type: 'enum', required: false })
    expect(byName.genre).toMatchObject({ type: 'string | string[]' })
    expect(byName.name).toMatchObject({
      type: 'string',
      constraints: 'max 40 chars',
    })
  })

  it('looks through refinements and ignores the body', () => {
    const query = z
      .object({ a: z.string().optional() })
      .superRefine(() => undefined)
    expect(
      deriveParams(request(z.object({}), query)).map((p) => p.name)
    ).toEqual(['a'])
  })

  it('returns nothing for parameterless routes', () => {
    expect(deriveParams(request(z.object({}), z.object({})))).toEqual([])
  })
})
