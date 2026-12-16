/**
 * Unit tests for the search relevance SQL builders.
 *
 * @module lib/db/__tests__/text-rank
 * @remarks
 * Renders the fragments offline with `PgDialect` (no DB connection) and
 * checks the JS-side query normalization they bind.
 */
import { describe, expect, it } from 'vitest'
import { PgDialect } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import {
  accentTolerantPattern,
  buildSearchTerms,
  relevanceOrderSql,
  splitSearchWords,
  textMatchTierSql,
  textSimilaritySql,
} from '@lib/db/text-rank'

const dialect = new PgDialect()
const render = (fragment: ReturnType<typeof sql>) =>
  dialect.sqlToQuery(fragment)

describe('splitSearchWords', () => {
  it('splits on whitespace, commas and punctuation, deduplicated', () => {
    expect(splitSearchWords('Hanazawa, Kana kana')).toEqual([
      'hanazawa',
      'kana',
    ])
    expect(splitSearchWords('Re:Zero (2016)')).toEqual(['re', 'zero', '2016'])
  })

  it('returns no words for punctuation-only input', () => {
    expect(splitSearchWords('!!! ...')).toEqual([])
  })

  it('caps the number of words', () => {
    expect(splitSearchWords('a b c d e f g h i j k l')).toHaveLength(8)
  })
})

describe('accentTolerantPattern', () => {
  it('lets every foldable letter match its accented forms', () => {
    const pattern = new RegExp(`^${accentTolerantPattern('pokemon')}$`)

    expect(pattern.test('pokémon')).toBe(true)
    expect(pattern.test('pokemon')).toBe(true)
    expect(pattern.test('pokamon')).toBe(false)
  })

  it('matches upper-case accented forms too', () => {
    const pattern = new RegExp(`^${accentTolerantPattern('okami')}$`)

    // Upper-case forms are in the class, so `~*` needs no locale case folding.
    expect(pattern.test('ōkami')).toBe(true)
    expect(pattern.test('Ōkami')).toBe(true)
  })

  it('lets an apostrophe sit between letters, as folding drops it', () => {
    const pattern = new RegExp(`^${accentTolerantPattern('hells')}$`)

    expect(pattern.test("hell's")).toBe(true)
    expect(pattern.test('hell’s')).toBe(true)
    expect(pattern.test('hells')).toBe(true)
  })

  it('keeps letters and digits without accented forms literal', () => {
    expect(accentTolerantPattern('q9ガ').replaceAll(/\[[^\]]*\]\?/g, '')).toBe(
      'q9ガ'
    )
  })
})

describe('buildSearchTerms', () => {
  it('keeps the word-joined key in query order', () => {
    expect(buildSearchTerms('Kana, Hanazawa!')).toEqual({
      key: 'kana hanazawa',
      words: ['kana', 'hanazawa'],
    })
  })
})

describe('textMatchTierSql', () => {
  it('binds the query key and one whole-word and prefix pattern per word', () => {
    const { sql: text, params } = render(
      textMatchTierSql(sql`t.name`, 'kana hanazawa')
    )

    expect(text.toLowerCase()).toContain('case')
    expect(text).toContain('t.name')
    expect(text).toContain('search_fold(t.name)')
    expect(params).toContain('kana hanazawa')
    expect(params).toContain(String.raw`\m${accentTolerantPattern('kana')}\M`)
    expect(params).toContain(String.raw`\m${accentTolerantPattern('hanazawa')}`)
    expect(params).toContain(2)
  })

  it('never inlines user input into the SQL text', () => {
    const { sql: text } = render(textMatchTierSql(sql`t.name`, "o'neil %_"))

    expect(text).not.toContain('neil')
  })

  it('falls back to exact-or-contains for a query with no words', () => {
    const { sql: text, params } = render(textMatchTierSql(sql`t.name`, '!!!'))

    expect(text).not.toContain('~')
    expect(params).toContain('!!!')
  })
})

describe('textSimilaritySql', () => {
  it('compares against the normalized query', () => {
    const { sql: text, params } = render(
      textSimilaritySql(sql`t.name`, 'Pokémon')
    )

    expect(text).toContain('similarity(coalesce(search_fold(t.name)')
    expect(params).toContain('pokemon')
  })
})

describe('relevanceOrderSql', () => {
  it('orders tier, popularity, similarity, length then id', () => {
    const fragments = relevanceOrderSql({
      tier: sql`tier`,
      popularity: sql`pop`,
      similarity: sql`sim`,
      length: sql`len`,
      id: sql`id`,
    })
    const text = fragments.map((fragment) => render(fragment).sql).join(', ')

    expect(text).toBe(
      'tier asc, pop desc nulls last, sim desc, len asc, id asc'
    )
  })
})
