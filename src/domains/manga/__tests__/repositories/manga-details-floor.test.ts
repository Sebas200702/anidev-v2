/**
 * Parental `safe` floor of the printed-media detail queries (SQL generation).
 *
 * @module domains/manga/__tests__/repositories/manga-details-floor
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { db } = await import('@db/client')
const { manga } = await import('@db/schemas/manga')
const { mangaRelation } = await import('@db/schemas/manga-relations')
const { buildMangaDetailFilter, buildRelatedFilter } = await import(
  '@manga/repositories/manga-details'
)

describe('manga detail floor', () => {
  it('excludes works tagged with an adult genre from the detail', () => {
    const { sql, params } = db
      .select()
      .from(manga)
      .where(buildMangaDetailFilter(7))
      .toSQL()

    expect(sql).toContain('"manga_genre"')
    expect(sql).toContain('not in')
    expect(params).toEqual(expect.arrayContaining([7, 'Hentai', 'Erotica']))
  })

  it('excludes adult works from the related list', () => {
    const { sql, params } = db
      .select()
      .from(mangaRelation)
      .where(buildRelatedFilter(7))
      .toSQL()

    expect(sql).toContain('"related_manga_id" not in')
    expect(params).toEqual(expect.arrayContaining([7, 'Hentai', 'Erotica']))
  })
})
