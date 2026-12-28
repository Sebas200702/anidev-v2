/**
 * Integration: the batched source manga lookup answers like the one anime at a
 * time lookup.
 *
 * @module domains/search/__tests__/repositories/welcome-repository.integration
 * @remarks Opt-in (`RUN_DB_TESTS`), read only.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: process.env.DATABASE_URL, NODE_ENV: 'test' },
}))

describe.skipIf(!process.env.RUN_DB_TESTS)('welcomeRepository', () => {
  it('finds the source manga of the 60 most popular anime', async () => {
    const { Pool } = (await import('pg')).default
    const pool = new Pool({ connectionString: process.env.DATABASE_URL })
    const { welcomeRepository } = await import('@search/repositories/welcome')
    const { animeSourceMangaRepository } = await import(
      '@anime/repositories/anime-source-manga'
    )
    const { rows } = await pool.query<{ id: number }>(
      `SELECT mal_id AS id FROM anime WHERE NOT is_adult
        ORDER BY members DESC NULLS LAST, mal_id LIMIT 60`
    )
    const ids = rows.map((row) => row.id)

    const batched = await welcomeRepository.findSourceMangas(ids)
    const single = await Promise.all(
      ids.map(async (animeId) => {
        const manga = await animeSourceMangaRepository.findSourceManga(animeId)
        return manga && { animeId, ...manga }
      })
    )

    expect(
      batched
        .map(({ animeId, malId, title }) => ({ animeId, malId, title }))
        .toSorted((a, b) => a.animeId - b.animeId)
    ).toEqual(
      single
        .filter(Boolean)
        .toSorted((a, b) => (a?.animeId ?? 0) - (b?.animeId ?? 0))
    )
    await pool.end()
  }, 30_000)
})
