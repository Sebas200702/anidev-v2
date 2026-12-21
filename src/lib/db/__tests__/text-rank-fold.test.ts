/**
 * Unit tests for the search folding shared by the query (JS) and the stored
 * text (SQL `search_fold()`).
 *
 * @module lib/db/__tests__/text-rank-fold
 * @remarks Renders fragments offline with `PgDialect`; the migration check
 * reads the committed SQL file, so the JS map and the database function
 * cannot drift apart silently.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PgDialect } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import {
  SEARCH_APOSTROPHE_PATTERN,
  SEARCH_FOLD_FROM,
  SEARCH_FOLD_TO,
  SEARCH_SEPARATOR_PATTERN,
  compactFoldedContainsSql,
  foldSearchText,
  foldedContainsSql,
  foldedEqualsSql,
  searchContainsSql,
} from '@lib/db/text-rank'

const dialect = new PgDialect()
const column = sql.raw('t.title')
const render = (fragment: ReturnType<typeof sql> | undefined) =>
  dialect.sqlToQuery(fragment ?? sql`missing`)

describe('foldSearchText', () => {
  it.each([
    ['  Pokémon ÔTOME  ', 'pokemon otome'],
    ['Re:Zero kara Hajimeru', 're zero kara hajimeru'],
    ["Hell's Paradise", 'hells paradise'],
    ['Hell’s Paradise', 'hells paradise'],
    ['Ōkami Kakushi', 'okami kakushi'],
    ['Sōsō no Frieren', 'soso no frieren'],
    ['Đặng Thị Ngọc', 'dang thi ngoc'],
    ['Łódź Ørsted', 'lodz orsted'],
    ['Steins;Gate 0', 'steins gate 0'],
    ['Love Live!☆Sunshine♪', 'love live sunshine'],
    ['「進撃の巨人」', '進撃の巨人'],
    ['éte', 'ete'],
    ['!!! ...', ''],
  ])('%j → %j', (input, folded) => {
    expect(foldSearchText(input)).toBe(folded)
  })

  it('keeps non-Latin scripts whole (no dakuten stripping)', () => {
    expect(foldSearchText('ガンダム・ビルド')).toBe('ガンダム ビルド')
  })

  it('pairs every folded letter with one plain lower-case letter', () => {
    expect([...SEARCH_FOLD_FROM]).toHaveLength([...SEARCH_FOLD_TO].length)
    expect(SEARCH_FOLD_TO).toMatch(/^[a-z]+$/)
  })
})

describe('search_fold() migration', () => {
  const migration = readFileSync(
    resolve(__dirname, '../../../../drizzle/0038_search_fold.sql'),
    'utf8'
  )

  it('uses the same map and patterns as foldSearchText', () => {
    expect(migration).toContain(`'${SEARCH_FOLD_FROM}'`)
    expect(migration).toContain(`'${SEARCH_FOLD_TO}'`)
    expect(migration).toContain(`'${SEARCH_APOSTROPHE_PATTERN}', ''`)
    expect(migration).toContain(`'${SEARCH_SEPARATOR_PATTERN}', ' '`)
  })

  it('is immutable, so expression indexes can use it', () => {
    expect(migration).toMatch(/search_fold[\s\S]*IMMUTABLE/)
  })
})

describe('folded conditions', () => {
  it('compares the folded column with the folded, escaped query', () => {
    const { sql: text, params } = render(
      foldedContainsSql(column, 'Pokémon: Sun')
    )

    expect(text).toBe('search_fold(t.title) LIKE $1')
    expect(params).toEqual(['%pokemon sun%'])
  })

  it('returns undefined when the query folds to nothing', () => {
    expect(foldedContainsSql(column, '!!!')).toBeUndefined()
    expect(foldedEqualsSql(column, '...')).toBeUndefined()
    expect(compactFoldedContainsSql(column, '%')).toBeUndefined()
  })

  it('ignores spaces on both sides in the compact form', () => {
    const { sql: text, params } = render(
      compactFoldedContainsSql(column, 'Re: Zéro')
    )

    expect(text).toBe(`replace(search_fold(t.title), ' ', '') LIKE $1`)
    expect(params).toEqual(['%rezero%'])
  })

  it('falls back to an escaped raw ILIKE for punctuation-only queries', () => {
    const { sql: text, params } = dialect.sqlToQuery(
      searchContainsSql(column, ' 100% ')
    )
    expect(text).toBe('search_fold(t.title) LIKE $1')
    expect(params).toEqual(['%100%'])

    const fallback = dialect.sqlToQuery(searchContainsSql(column, ' !%! '))
    expect(fallback.sql).toBe('t.title ILIKE $1')
    expect(fallback.params).toEqual(['%!\\%!%'])
  })
})
