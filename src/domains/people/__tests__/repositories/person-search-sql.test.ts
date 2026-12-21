/**
 * SQL-generation tests of the person (staff) name search.
 *
 * @module domains/people/__tests__/repositories/person-search-sql
 * @remarks Rendered offline with `PgDialect` (no DB connection).
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { PgDialect } = await import('drizzle-orm/pg-core')
const { personNameMatchSql, personSearchOrderSql } = await import(
  '@people/repositories/person-search/helpers'
)

const dialect = new PgDialect()

describe('personNameMatchSql', () => {
  it('matches every folded word of the query in any order', () => {
    const { sql, params } = dialect.sqlToQuery(
      personNameMatchSql('Kana Hanazawa')
    )

    expect(sql.match(/search_fold\("staff"\."name"\) LIKE/g)).toHaveLength(2)
    expect(params).toEqual(['%kana%', '%hanazawa%'])
  })

  it('folds accents and punctuation of the query like the stored name', () => {
    const { params } = dialect.sqlToQuery(personNameMatchSql('Hanazawa, Kána'))

    expect(params).toEqual(['%hanazawa%', '%kana%'])
  })

  it('never lets LIKE wildcards of the query act as wildcards', () => {
    const { params } = dialect.sqlToQuery(personNameMatchSql('a%b'))

    expect(params).toEqual(['%a%', '%b%'])
  })
})

describe('personSearchOrderSql', () => {
  it('ranks by tier, credits, similarity, name length, then id', () => {
    const text = personSearchOrderSql('kana hanazawa')
      .map((fragment) => dialect.sqlToQuery(fragment).sql)
      .join(', ')

    expect(text).toMatch(/^\(case[\s\S]* end\) asc, /i)
    expect(text).toContain('"character_voice_actor"')
    expect(text).toContain('"anime_staff"')
    expect(text).toMatch(
      /desc nulls last, similarity\([\s\S]*\) desc, length\("staff"\."name"\) asc, "staff"\."mal_id" asc$/
    )
  })
})
