/**
 * Folding and LIKE-escaping of the anime title match conditions.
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
  it('folds the titles and the query alike (accents, case, punctuation)', () => {
    const { sql, params } = renderWhere(animeTitleMatch(' Pokémon: ÔTOME '))
    expect(sql).toContain('search_fold("anime"."title")')
    expect(sql).toContain('search_fold("anime"."title_english")')
    expect(sql).toContain('search_fold("anime_title_synonym"."title")')
    expect(params).toContain('%pokemon otome%')
  })

  it('never lets %, _ or \\ act as wildcards in animeTitleMatch', () => {
    const { params } = renderWhere(animeTitleMatch(' 100%_a\\b '))
    expect(params).toContain('%100 a b%')
  })

  it('falls back to an escaped ILIKE for a query that folds to nothing', () => {
    const { sql, params } = renderWhere(animeTitleMatch('%_%'))
    expect(sql).toContain('ILIKE')
    expect(params).toContain('%\\%\\_\\%%')
  })

  it('applies the stored adult floor in safeAnimeIdsByTitle', () => {
    const { sql } = renderWhere(safeAnimeIdsByTitle('x'))
    expect(sql).toContain('NOT "anime"."is_adult"')
    expect(sql).not.toContain('anime_genre')
  })

  it('never lets %, _ or \\ act as wildcards in safeAnimeIdsByTitle', () => {
    const { params } = renderWhere(safeAnimeIdsByTitle('50%'))
    expect(params).toContain('%50%')
  })
})
