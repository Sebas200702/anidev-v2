/**
 * Every artist reader leaves merged duplicates out, and a merge is followed
 * one hop only.
 *
 * @module domains/music/__tests__/repositories/artist-merge-sql
 * @remarks Rendered offline with `PgDialect` (no DB connection).
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { PgDialect } = await import('drizzle-orm/pg-core')
const { keptArtistSql, previewArtistIdSql } = await import(
  '@music/repositories/artist-merge/sql'
)
const { artistPickSql } = await import(
  '@search/repositories/home-trending/sql-people'
)
const { artistPreviewSql } = await import(
  '@search/repositories/search-preview/sql-people'
)
const { artistFrom } = await import(
  '@seo/repositories/sitemap-entities/sources'
)

const text = (
  query: Parameters<InstanceType<typeof PgDialect>['sqlToQuery']>[0]
) => new PgDialect().sqlToQuery(query).sql.replaceAll(/\s+/g, ' ')

describe('merged artists', () => {
  it('follows a merge only when the kept row is not merged itself', () => {
    // A chain or a cycle never resolves, so two pages cannot redirect in turn.
    expect(text(keptArtistSql(1))).toMatch(
      /JOIN artist kept ON kept\.id = src\.merged_into AND kept\.merged_into IS NULL/
    )
    expect(text(previewArtistIdSql(1))).toContain('kept.merged_into IS NULL')
  })

  it('leaves merged rows out of the sitemap and the home pick', () => {
    expect(text(artistFrom)).toContain('ar.merged_into IS NULL')
    expect(text(artistPickSql())).toContain('ar.merged_into IS NULL')
  })

  it('previews the kept artist for a merged id', () => {
    expect(text(artistPreviewSql(1))).toContain('kept.merged_into IS NULL')
  })
})
