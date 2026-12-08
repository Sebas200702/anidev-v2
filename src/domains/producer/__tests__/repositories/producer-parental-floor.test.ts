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
    expect(sql).toContain('a.rating IS NULL')
    expect(sql).toContain('manga_genre')
    expect(params).toEqual(
      expect.arrayContaining(['Rx - Hentai', 'Hentai', 'Erotica', 14])
    )
  })

  it('narrows both branches by role', () => {
    const { sql, params } = renderWhere(safeCreditsSql({ role: 'studio' }))

    expect(sql).toContain('ap.role =')
    expect(sql).toContain('mp.role =')
    expect(params.filter((value) => value === 'studio')).toHaveLength(2)
  })
})

describe('producerListFromSql', () => {
  it('escapes LIKE wildcards of the title search', () => {
    const { params } = renderWhere(
      producerListFromSql({ query: '100%_x\\' } as never)
    )
    expect(params).toContain('%100\\%\\_x\\\\%')
  })

  it('applies the floor to the credits it counts', () => {
    const { sql, params } = renderWhere(producerListFromSql({} as never))
    expect(sql).toContain('JOIN anime a')
    expect(params).toContain('Rx - Hentai')
  })
})
