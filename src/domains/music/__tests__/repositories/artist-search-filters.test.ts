/**
 * SQL-generation tests of the artist search filters (`type`, `minSongs`,
 * `provider`), browse mode and sorts.
 *
 * @module domains/music/__tests__/repositories/artist-search-filters
 * @remarks Rendered offline with `PgDialect` (no DB connection).
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { PgDialect } = await import('drizzle-orm/pg-core')
const { sql } = await import('drizzle-orm')
const { artistHavingSql, artistListOrderSql, artistNameMatchSql } =
  await import('@music/repositories/artist-search/helpers')

const dialect = new PgDialect()
const render = (fragment: ReturnType<typeof sql> | undefined) =>
  fragment ? dialect.sqlToQuery(fragment) : undefined
const renderOrder = (fragments: ReturnType<typeof sql>[]) =>
  fragments.map((fragment) => dialect.sqlToQuery(fragment).sql).join(', ')

describe('artistNameMatchSql', () => {
  it('matches nothing extra in browse mode (no query)', () => {
    expect(artistNameMatchSql(undefined)).toBeUndefined()
    expect(artistNameMatchSql('   ')).toBeUndefined()
  })

  it('matches the folded name against the folded query', () => {
    const query = render(artistNameMatchSql('Aimér a%b'))
    expect(query?.sql).toBe('search_fold("artist"."name") LIKE $1')
    expect(query?.params).toEqual(['%aimer a b%'])
  })
})

describe('artistHavingSql', () => {
  const songs = sql`songs`

  it('is empty without filters', () => {
    expect(artistHavingSql({}, songs)).toBeUndefined()
  })

  it('requires at least one theme of the type', () => {
    const query = render(artistHavingSql({ type: 'OP' }, songs))
    expect(query?.sql).toMatch(/bool_or\("music"\."type" = \$1\)/)
    expect(query?.params).toEqual(['OP'])
  })

  it('requires a minimum song count', () => {
    const query = render(artistHavingSql({ minSongs: 5 }, songs))
    expect(query?.sql).toMatch(/songs >= \$1/)
    expect(query?.params).toEqual([5])
  })

  it('requires one song on any given provider', () => {
    const query = render(
      artistHavingSql({ provider: ['spotify', 'apple'] }, songs)
    )
    expect(query?.sql).toMatch(
      /bool_or\("music"\."id" in \(select "music_id" from "music_stream" where "music_stream"\."provider" in \(\$1, \$2\)\)\)/
    )
  })

  it('ignores an empty provider list and combines the rest with and', () => {
    const query = render(
      artistHavingSql({ type: 'ED', minSongs: 2, provider: [] }, songs)
    )
    expect(query?.sql).toMatch(/bool_or[\s\S]* and songs >= /)
    expect(query?.sql).not.toContain('music_stream')
  })
})

describe('artistListOrderSql', () => {
  const songs = sql`songs`

  it('ranks a search by relevance by default', () => {
    expect(renderOrder(artistListOrderSql({ query: 'lisa' }, songs))).toMatch(
      /^LEAST\(\(case[\s\S]* asc, songs desc nulls last, /i
    )
  })

  it('ranks browse mode by song count, then name', () => {
    const expected =
      /^songs desc nulls last, "artist"\."name" asc, "artist"\."id" asc$/
    expect(renderOrder(artistListOrderSql({}, songs))).toMatch(expected)
    expect(
      renderOrder(artistListOrderSql({ sort: 'relevance' }, songs))
    ).toMatch(expected)
    expect(
      renderOrder(artistListOrderSql({ query: 'lisa', sort: 'songs' }, songs))
    ).toMatch(expected)
  })

  it('orders by name alphabetically', () => {
    expect(
      renderOrder(artistListOrderSql({ query: 'lisa', sort: 'name' }, songs))
    ).toMatch(/^"artist"\."name" asc, "artist"\."id" asc$/)
  })
})
