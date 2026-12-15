/**
 * Parental `safe` floor of the music list and detail queries (SQL generation).
 *
 * @module domains/music/__tests__/repositories/music-parental-floor
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { and } = await import('drizzle-orm')
const { db } = await import('@db/client')
const { music } = await import('@db/schemas/music')
const { buildMusicListFilters } = await import('@music/repositories/music-list')
const { safeMusicFilter } = await import('@music/repositories/safe-music')

const render = (conditions: ReturnType<typeof buildMusicListFilters>) =>
  db
    .select()
    .from(music)
    .where(and(...conditions))
    .toSQL()

describe('safeMusicFilter', () => {
  it('keeps a theme unless every anime it belongs to is adult', () => {
    const { sql, params } = db
      .select()
      .from(music)
      .where(safeMusicFilter())
      .toSQL()

    expect(sql).toContain('"music"."is_safe"')
    expect(sql).not.toContain('anime_music')
    expect(params).toEqual([])
  })

  it('needs no anime or genre join (triggers keep the flag current)', () => {
    const { sql } = db.select().from(music).where(safeMusicFilter()).toSQL()

    expect(sql).not.toContain('anime_genre')
    expect(sql).not.toContain('"anime"')
  })
})

describe('buildMusicListFilters — parental floor', () => {
  it('applies the floor to an unfiltered listing', () => {
    const { sql, params } = render(buildMusicListFilters({}))
    expect(sql).toContain('"music"."is_safe"')
    expect(params).toEqual([])
  })

  it('applies the floor on top of a theme-name search', () => {
    const { sql, params } = render(buildMusicListFilters({ query: 'blue' }))
    expect(sql).toContain('"music"."is_safe"')
    expect(params).not.toContain('Rx - Hentai')
  })
})
