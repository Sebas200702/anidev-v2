/**
 * SQL of the character parental floor.
 *
 * @module domains/people/__tests__/repositories/safe-character-sql
 */
import { sql as sqlTag } from 'drizzle-orm'
import { describe, expect, it, vi } from 'vitest'
import { renderWhere } from '@shared/__tests__/helpers/drizzle-capture'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { safeCharacterSql, safeCharacterIdSql } = await import(
  '@people/repositories/shared/safe-character'
)

describe('safeCharacterSql', () => {
  it('hides characters whose only appearances are adult anime', () => {
    const { sql, params } = renderWhere(safeCharacterSql())
    expect(sql).toContain('NOT EXISTS')
    expect(sql).toContain('anime_character')
    expect(sql).toContain('NOT a.is_adult')
    expect(params).toEqual([])
  })

  it('also counts the manga appearances, so adult-only manga hides', () => {
    const { sql } = renderWhere(safeCharacterSql())
    expect(sql).toContain('manga_character')
    expect(sql).toContain('NOT m.is_adult')
    expect(sql).toMatch(/NOT EXISTS \(\s*SELECT 1 FROM anime_character/)
    expect(sql).toMatch(/NOT EXISTS \(\s*SELECT 1 FROM manga_character/)
  })

  it('reads the stored flag instead of the genre tables', () => {
    const { sql } = renderWhere(safeCharacterSql())
    expect(sql).not.toContain('anime_genre')
  })
})

describe('safeCharacterIdSql', () => {
  it('excludes characters whose every anime and manga work is adult', () => {
    const { sql } = renderWhere(safeCharacterIdSql(sqlTag`c.mal_id`))
    expect(sql).toContain('NOT IN')
    expect(sql).toContain('anime_character')
    expect(sql).toContain('manga_character')
    expect(sql).toContain('NOT m.is_adult')
  })
})
