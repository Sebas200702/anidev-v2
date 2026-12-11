/**
 * Request schemas of the filtered character / staff search.
 *
 * @module domains/people/__tests__/schemas/people-search-schema
 */
import { describe, expect, it } from 'vitest'
import {
  characterSearchQuerySchema,
  personSearchQuerySchema,
} from '@people/schemas/people-search-schema'

describe('characterSearchQuerySchema', () => {
  it('makes the query optional (browse) and treats blank as missing', () => {
    expect(characterSearchQuerySchema.parse({})).toEqual({
      page: 1,
      limit: 20,
    })
    expect(
      characterSearchQuerySchema.parse({ query: '  ' }).query
    ).toBeUndefined()
  })

  it('keeps the minimum length only when a query is present', () => {
    expect(characterSearchQuerySchema.safeParse({ query: 'a' }).success).toBe(
      false
    )
    expect(characterSearchQuerySchema.parse({ query: ' lu ' }).query).toBe('lu')
  })

  it('reads roles and languages as arrays or comma-separated text', () => {
    const parsed = characterSearchQuerySchema.parse({
      role: 'Main,Supporting',
      language: ['Japanese', 'English'],
      sort: 'name',
    })
    expect(parsed.role).toEqual(['Main', 'Supporting'])
    expect(parsed.language).toEqual(['Japanese', 'English'])
    expect(parsed.sort).toBe('name')
  })

  it('rejects unknown roles and sorts', () => {
    expect(
      characterSearchQuerySchema.safeParse({ role: 'Background' }).success
    ).toBe(false)
    expect(
      characterSearchQuerySchema.safeParse({ sort: 'members' }).success
    ).toBe(false)
  })
})

describe('personSearchQuerySchema', () => {
  it('accepts kind, languages and a birth decade', () => {
    const parsed = personSearchQuerySchema.parse({
      kind: 'voice-actor',
      language: 'English',
      decade: '1990',
    })
    expect(parsed).toMatchObject({
      kind: 'voice-actor',
      language: ['English'],
      decade: 1990,
    })
  })

  it('rejects a decade that is not a multiple of ten', () => {
    expect(personSearchQuerySchema.safeParse({ decade: 1995 }).success).toBe(
      false
    )
    expect(personSearchQuerySchema.safeParse({ decade: '' }).success).toBe(true)
  })
})
