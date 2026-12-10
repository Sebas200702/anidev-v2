/**
 * SQL shape of the shared anime parental floor.
 *
 * @module domains/anime/__tests__/repositories/parental-floor
 */
import { describe, expect, it, vi } from 'vitest'
import { renderWhere } from '@shared/__tests__/helpers/drizzle-capture'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { sql: rawSql } = await import('drizzle-orm')
const { anime } = await import('@db/schemas/anime')
const { safeAnimeFloor } = await import('@anime/repositories/parental-floor')

describe('safeAnimeFloor', () => {
  const { sql, params } = renderWhere(safeAnimeFloor(anime.malId, anime.rating))

  it('keeps the rating floor: adult ratings out, NULL ratings kept', () => {
    expect(sql).toContain('"anime"."rating" IS NULL')
    expect(sql.toLowerCase()).toContain('not in')
    expect(params).toContain('Rx - Hentai')
  })

  it('excludes the Hentai genre for any rating via a correlated NOT EXISTS', () => {
    expect(sql).toContain('NOT EXISTS')
    expect(sql).toContain('anime_genre')
    expect(sql).toContain('"anime"."mal_id"')
    expect(params).toContain('Hentai')
  })

  it('excludes Erotica only when the rating is NULL', () => {
    expect(params).toContain('Erotica')
    expect(sql).toMatch(/"anime"\."rating" is null and/i)
  })

  it('accepts raw SQL fragments for aliased anime tables', () => {
    const { sql: aliased } = renderWhere(
      safeAnimeFloor(rawSql.raw('a.mal_id'), rawSql.raw('a.rating'))
    )
    expect(aliased).toContain('a.mal_id')
    expect(aliased).toContain('a.rating IS NULL')
  })
})
