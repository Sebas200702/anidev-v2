/**
 * Parental `safe` floor of producer credit counts and list search escaping.
 *
 * @module domains/producer/__tests__/repositories/producer-parental-floor
 */
import { describe, expect, it, vi } from 'vitest'
import { renderWhere } from '@shared/__tests__/helpers/drizzle-capture'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { safeCreditsSql } = await import(
  '@producer/repositories/producer-credits'
)
const { producerListFromSql } = await import(
  '@producer/repositories/producer-list/helpers'
)

describe('safeCreditsSql', () => {
  it('counts only non-adult anime and non-adult manga', () => {
    const { sql, params } = renderWhere(safeCreditsSql({ producerId: 14 }))

    expect(sql).toContain('JOIN anime a ON a.mal_id = ap.anime_id')
    expect(sql).toContain('JOIN manga m ON m.mal_id = mp.manga_id')
    expect(sql).toContain('NOT a.is_adult')
    expect(sql).toContain('NOT m.is_adult')
    expect(params).toEqual(expect.arrayContaining([14]))
  })

  it('narrows both branches by role', () => {
    const { sql, params } = renderWhere(safeCreditsSql({ role: 'studio' }))

    expect(sql).toContain('ap.role =')
    expect(sql).toContain('mp.role =')
    expect(params.filter((value) => value === 'studio')).toHaveLength(2)
  })
})

describe('producerListFromSql', () => {
  it('folds the title search and never lets wildcards through', () => {
    const { sql, params } = renderWhere(
      producerListFromSql({ query: 'Gainax 100%_x\\' } as never)
    )
    expect(sql).toContain('search_fold(t.title) LIKE')
    expect(params).toContain('%gainax 100 x%')
  })

  it('applies the floor to the credits it counts', () => {
    const { sql } = renderWhere(producerListFromSql({} as never))
    expect(sql).toContain('JOIN anime a')
    expect(sql).toContain('NOT a.is_adult')
  })
})
