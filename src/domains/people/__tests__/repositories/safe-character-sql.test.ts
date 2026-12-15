/**
 * SQL of the character parental floor.
 *
 * @module domains/people/__tests__/repositories/safe-character-sql
 */
import { describe, expect, it, vi } from 'vitest'
import { renderWhere } from '@shared/__tests__/helpers/drizzle-capture'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { safeCharacterSql } = await import(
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

  it('reads the stored flag instead of the genre tables', () => {
    const { sql } = renderWhere(safeCharacterSql())
    expect(sql).not.toContain('anime_genre')
  })
})
