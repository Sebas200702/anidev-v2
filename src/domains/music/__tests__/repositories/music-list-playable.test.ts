/**
 * Unit tests for the playable floor of the public music lists.
 *
 * @module domains/music/__tests__/repositories/music-list-playable
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { and } = await import('drizzle-orm')
const { db } = await import('@db/client')
const { music } = await import('@db/schemas/music')
const { buildMusicListFilters } = await import('@music/repositories/music-list')

const whereSql = (params: Parameters<typeof buildMusicListFilters>[0]) =>
  db
    .select()
    .from(music)
    .where(and(...buildMusicListFilters(params)))
    .toSQL().sql

describe('buildMusicListFilters — playable floor', () => {
  it('lists only songs with a theme version in search and shelves', () => {
    expect(whereSql({ query: 'idol' })).toContain('"music_version"')
    expect(whereSql({ type: 'OP' })).toContain('"music_version"')
  })

  it("keeps the artist's unplayable songs visible on the artist page", () => {
    expect(whereSql({ artistIds: [3] })).not.toContain('"music_version"')
  })
})
