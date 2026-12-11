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

    expect(sql).toContain('not exists')
    expect(sql).toContain('"anime_music"')
    expect(sql.toLowerCase()).toContain('rating" is null')
    expect(params).toContain('Rx - Hentai')
  })

  it('treats a genre-flagged anime as adult too', () => {
    const { sql, params } = db
      .select()
      .from(music)
      .where(safeMusicFilter())
      .toSQL()

    expect(sql).toContain('anime_genre')
    expect(params).toEqual(expect.arrayContaining(['Hentai', 'Erotica']))
  })
})

describe('buildMusicListFilters — parental floor', () => {
  it('applies the floor to an unfiltered listing', () => {
    const { sql, params } = render(buildMusicListFilters({}))
    expect(sql).toContain('"anime_music"')
    expect(params).toContain('Rx - Hentai')
  })

  it('applies the floor on top of a theme-name search', () => {
    const { sql, params } = render(buildMusicListFilters({ query: 'blue' }))
    expect(sql).toContain('not exists')
    expect(params).toContain('Rx - Hentai')
  })
})
