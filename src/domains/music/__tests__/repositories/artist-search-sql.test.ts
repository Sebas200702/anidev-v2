/**
 * SQL-generation tests of the music artist search order.
 *
 * @module domains/music/__tests__/repositories/artist-search-sql
 * @remarks Rendered offline with `PgDialect` (no DB connection).
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { PgDialect } = await import('drizzle-orm/pg-core')
const { sql } = await import('drizzle-orm')
const { artistSearchOrderSql, artistWhereSql } = await import(
  '@music/repositories/artist-search/helpers'
)

describe('artistSearchOrderSql', () => {
  it('ranks by name tier, songs, similarity, name length, then id', () => {
    const dialect = new PgDialect()
    const text = artistSearchOrderSql('lisa', sql`songs`)
      .map((fragment) => dialect.sqlToQuery(fragment).sql)
      .join(', ')

    expect(text).toMatch(/^LEAST\(\(case[\s\S]* asc, songs desc nulls last, /i)
    expect(text).toMatch(
      /similarity\([\s\S]*\) desc, length\("artist"\."name"\) asc, "artist"\."id" asc$/
    )
  })
})

describe('artistWhereSql', () => {
  it('leaves merged duplicates out, with or without a term', () => {
    const dialect = new PgDialect()
    for (const term of [undefined, 'lisa']) {
      const where = artistWhereSql(term) ?? sql``
      expect(dialect.sqlToQuery(where).sql).toContain(
        '"artist"."merged_into" is null'
      )
    }
  })
})
