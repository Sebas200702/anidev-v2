/**
 * A blocked file does not make a title eligible for the carousel.
 *
 * @module domains/anime/__tests__/repositories/anime-carousel-unsafe-artwork
 */
import { PgDialect } from 'drizzle-orm/pg-core'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { buildCarouselFilters } = await import(
  '@anime/repositories/anime-carousel/filters'
)
const { UNSAFE_ARTWORK_SRC_PATTERN } = await import(
  '@media/utils/unsafe-artwork'
)

describe('buildCarouselFilters', () => {
  it('counts only artwork that may be shown, per required type', () => {
    const { sql, params } = new PgDialect().sqlToQuery(
      buildCarouselFilters({}, ['clearart', 'banner'])
    )

    expect(sql.match(/"anime_media"\."src" !~ \$\d+/g)).toHaveLength(2)
    expect(params).toContain(UNSAFE_ARTWORK_SRC_PATTERN)
  })
})
