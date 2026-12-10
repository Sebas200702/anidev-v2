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
    expect(sql).toContain('a.rating IS NULL')
    expect(params).toContain('Rx - Hentai')
  })

  it('also hides anime carrying an adult genre', () => {
    const { sql, params } = renderWhere(safeCharacterSql())
    expect(sql).toContain('anime_genre')
    expect(params).toEqual(expect.arrayContaining(['Hentai', 'Erotica']))
  })
})
