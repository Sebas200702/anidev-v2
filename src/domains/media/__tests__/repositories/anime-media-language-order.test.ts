/**
 * SQL-generation tests for the anime media language ordering.
 *
 * @module domains/media/__tests__/repositories/anime-media-language-order
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { db } = await import('@db/client')
const { animeMedia } = await import('@db/schemas/anime-media')
const { asc } = await import('drizzle-orm')
const { languageRank } = await import(
  '@media/repositories/anime-media/language-rank'
)

describe('languageRank', () => {
  const compiled = db
    .select()
    .from(animeMedia)
    .orderBy(asc(animeMedia.priority), asc(languageRank()), asc(animeMedia.id))
    .toSQL()

  it('ranks eng before jpn before anything else', () => {
    expect(compiled.sql).toContain('"language" = $1 then $2')
    expect(compiled.sql).toContain('"language" = $3 then $4')
    expect(compiled.params.slice(0, 5)).toEqual(['eng', 0, 'jpn', 1, 2])
  })

  it('sits between priority and id in the ORDER BY', () => {
    const order = compiled.sql.slice(compiled.sql.indexOf('order by'))
    const priority = order.indexOf('"priority"')
    const language = order.indexOf('"language"')
    const id = order.lastIndexOf('"id"')
    expect(priority).toBeGreaterThan(-1)
    expect(language).toBeGreaterThan(priority)
    expect(id).toBeGreaterThan(language)
  })
})
