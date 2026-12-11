/**
 * SQL-generation tests for the anime media ORDER BY.
 *
 * @module domains/media/__tests__/repositories/anime-media-language-order
 * @remarks Compiles the ordering with the real Drizzle builder (no DB connection).
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { db } = await import('@db/client')
const { animeMedia } = await import('@db/schemas/anime-media')
const { animeMediaOrder } = await import(
  '@media/repositories/anime-media/language-rank'
)

const orderSql = () =>
  db
    .select()
    .from(animeMedia)
    .orderBy(...animeMediaOrder())
    .toSQL().sql

describe('animeMediaOrder', () => {
  it('sorts by priority, then language rank, then id', () => {
    const sql = orderSql()
    const priority = sql.indexOf('"anime_media"."priority"')
    const rank = sql.indexOf('case')
    const id = sql.lastIndexOf('"anime_media"."id"')

    expect(priority).toBeGreaterThan(-1)
    expect(rank).toBeGreaterThan(priority)
    expect(id).toBeGreaterThan(rank)
  })

  it('ranks eng=0, jpn=1, anything else or NULL=2', () => {
    const sql = orderSql()

    expect(sql).toMatch(/when "anime_media"."language" = 'eng' then 0/i)
    expect(sql).toMatch(/when "anime_media"."language" = 'jpn' then 1/i)
    expect(sql).toMatch(/else 2 end/i)
  })
})
