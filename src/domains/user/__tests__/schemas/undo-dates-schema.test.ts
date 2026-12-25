/**
 * Dates a client may send back on Undo.
 *
 * @module domains/user/__tests__/schemas/undo-dates-schema
 */
import { putContinueRequestSchema } from '@user/schemas/continue-schema'
import { userListEntrySchema } from '@user/schemas/user-list-schema'
import { describe, expect, it } from 'vitest'

const ahead = (minutes: number) =>
  new Date(Date.now() + minutes * 60_000).toISOString()

const parsers = {
  at: (at?: string) =>
    putContinueRequestSchema.safeParse({
      query: { kind: 'anime', id: 1, at },
    }),
  addedAt: (addedAt?: string) =>
    userListEntrySchema.safeParse({ animeId: 1, addedAt }),
  updatedAt: (updatedAt?: string) =>
    userListEntrySchema.safeParse({ animeId: 1, updatedAt }),
}

describe.each(Object.entries(parsers))('%s', (_name, parse) => {
  it.each([
    ['nothing', undefined, true],
    ['a past date', '2026-01-02T00:00:00.000Z', true],
    ['a little clock skew', ahead(4), true],
    ['a future date', ahead(10), false],
  ])('takes %s: %#', (_case, value, isValid) => {
    expect(parse(value).success).toBe(isValid)
  })
})
