/**
 * Integration: the carousel SQL never counts a blocked file.
 *
 * @module domains/anime/__tests__/repositories/anime-carousel-unsafe-artwork.integration
 * @remarks Opt-in (`RUN_DB_TESTS`), read only.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: process.env.DATABASE_URL, NODE_ENV: 'test' },
}))

/** Its only clear art is blocked. */
const BLOCKED_ANIME = 30831

describe.skipIf(!process.env.RUN_DB_TESTS)('carousel clear art', () => {
  it('does not offer a title whose clear art is all blocked', async () => {
    const { animeCarouselRepository } = await import(
      '@anime/repositories/anime-carousel/repository'
    )

    const rows = await animeCarouselRepository.getPopularWithMedia(5000, {}, [
      'clearart',
    ])

    expect(rows.map((row) => row.malId)).not.toContain(BLOCKED_ANIME)
  }, 30_000)
})
