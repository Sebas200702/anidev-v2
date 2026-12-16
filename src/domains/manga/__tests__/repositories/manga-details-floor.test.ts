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
const { buildMangaDetailFilter, buildRelatedFilter, isAdultMangaCondition } =
  await import('@manga/repositories/manga-details')

describe('manga detail floor', () => {
  it('classifies a row through the stored flag', () => {
    const { sql } = db
      .select({ adult: isAdultMangaCondition() })
      .from(manga)
      .toSQL()

    expect(sql).toContain('"is_adult"')
    expect(sql).not.toContain('"manga_genre"')
  })

  it('excludes works tagged with an adult genre from the detail', () => {
    const { sql, params } = db
      .select()
      .from(manga)
      .where(buildMangaDetailFilter(7))
      .toSQL()

    expect(sql).toContain('not "manga"."is_adult"')
    expect(sql).not.toContain('"manga_genre"')
    expect(params).toEqual([7])
  })

  it('excludes adult works from the related list', () => {
    const { sql, params } = db
      .select()
      .from(mangaRelation)
      .where(buildRelatedFilter(7))
      .toSQL()

    expect(sql).toContain('not "manga"."is_adult"')
    expect(sql).not.toContain('"manga_genre"')
    expect(params).toEqual([7])
  })
})
