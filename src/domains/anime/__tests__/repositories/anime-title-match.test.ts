/**
 * LIKE-escaping of the anime title match conditions.
 *
 * @module domains/anime/__tests__/repositories/anime-title-match
 */
import { describe, expect, it, vi } from 'vitest'
import { renderWhere } from '@shared/__tests__/helpers/drizzle-capture'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { animeTitleMatch, safeAnimeIdsByTitle } = await import(
  '@anime/repositories/anime-title-match'
)

describe('anime title match', () => {
  it('escapes %, _ and \\ in animeTitleMatch', () => {
    const { params } = renderWhere(animeTitleMatch(' 100%_a\\b '))
    expect(params).toContain('%100\\%\\_a\\\\b%')
  })

  it('applies the stored adult floor in safeAnimeIdsByTitle', () => {
    const { sql } = renderWhere(safeAnimeIdsByTitle('x'))
    expect(sql).toContain('NOT "anime"."is_adult"')
    expect(sql).not.toContain('anime_genre')
  })

  it('escapes %, _ and \\ in safeAnimeIdsByTitle', () => {
    const { params } = renderWhere(safeAnimeIdsByTitle('50%'))
    expect(params).toContain('%50\\%%')
  })
})
