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
const { animeMusic } = await import('@db/schemas/anime-entity-relations')
const { safeAnimeFloor } = await import('@anime/repositories/parental-floor')

describe('safeAnimeFloor', () => {
  const { sql, params } = renderWhere(safeAnimeFloor(anime.malId, anime.rating))

  it('reads the stored adult flag of the same row, with no lookup', () => {
    expect(sql).toBe('(NOT "anime"."is_adult")')
    expect(params).toEqual([])
  })

  it('does not rebuild the genre/rating logic in the query', () => {
    expect(sql).not.toContain('anime_genre')
    expect(sql).not.toContain('rating')
  })

  it('looks the flag up by primary key for a non-anime id column', () => {
    const { sql: fk } = renderWhere(
      safeAnimeFloor(animeMusic.animeId, anime.rating)
    )
    expect(fk).toContain('"anime"."is_adult"')
    expect(fk).toContain('"anime"."mal_id" = "anime_music"."anime_id"')
  })

  it('uses the flag of an aliased anime table', async () => {
    const { alias } = await import('drizzle-orm/pg-core')
    const a = alias(anime, 'a')
    const { sql: aliased } = renderWhere(safeAnimeFloor(a.malId, a.rating))
    expect(aliased).toBe('(NOT "a"."is_adult")')
  })

  it('does not trust a mal_id column of another table', async () => {
    const { manga } = await import('@db/schemas/manga')
    const { sql: other } = renderWhere(
      safeAnimeFloor(manga.malId, anime.rating)
    )
    expect(other).toContain('"anime"."mal_id" = "manga"."mal_id"')
  })

  it('looks the flag up by primary key for a raw SQL fragment', () => {
    const { sql: aliased } = renderWhere(
      safeAnimeFloor(rawSql.raw('a.mal_id'), rawSql.raw('a.rating'))
    )
    expect(aliased).toContain('"anime"."mal_id" = a.mal_id')
  })
})
