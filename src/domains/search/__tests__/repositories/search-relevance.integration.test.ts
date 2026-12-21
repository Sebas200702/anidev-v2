/**
 * Integration tests: catalog searches rank by match closeness.
 *
 * @module domains/search/__tests__/repositories/search-relevance.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Seeds probe anime, staff and studios
 * (`../fixtures/relevance-probes`, ids `999_077_xxx`) and checks the
 * order: match tier first (exact → whole word → word prefix → contains),
 * then popularity, then trigram similarity. Probe rows are removed after.
 *
 * Run locally: `RUN_DB_TESTS=1 bunx vitest run search-relevance.integration`
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)(
  'search relevance order (integration)',
  { timeout: 30_000 },
  () => {
    let pool: PgPool
    let probes: typeof import('@search/__tests__/fixtures/relevance-probes')

    beforeAll(async () => {
      await import('dotenv/config')
      const { Pool } = await import('pg')
      probes = await import('@search/__tests__/fixtures/relevance-probes')
      pool = new Pool({ connectionString: process.env.DATABASE_URL })
      await probes.removeRelevanceProbes(pool)
      await probes.seedRelevanceProbes(pool)
    })

    afterAll(async () => {
      if (!pool) return
      await probes.removeRelevanceProbes(pool)
      await pool.end()
    })

    it('ranks anime by best title tier, then members, then similarity', async () => {
      const { animeListRepository } = await import(
        '@anime/repositories/anime-list'
      )
      const rows = await animeListRepository.getAnimeList({
        page: 1,
        limit: 10,
        query: 'zqvx probe',
        sort: 'relevance',
        parentalVariant: 'full',
      })

      expect(rows.map(({ malId }) => malId)).toEqual([
        999_077_001, // exact, 10 members
        999_077_005, // exact synonym, 1 member
        999_077_006, // whole words, 1000 members, closer than …002
        999_077_002, // whole words, 1000 members
        999_077_003, // word prefixes, 5000 members
        999_077_004, // contains only, 9000 members
      ])
    })

    it('ranks staff with the same words in any order as exact', async () => {
      const { personSearchRepository } = await import(
        '@people/repositories/person-search'
      )
      const query = 'zqvkana zqvhana'
      const rows = await personSearchRepository.search({
        query,
        page: 1,
        limit: 10,
      })

      expect(rows.map(({ malId }) => malId)).toEqual([
        999_077_054, // exact, 2 credits
        999_077_051, // "Family, Given" = same words, no credits
        999_077_052, // whole words
        999_077_053, // word prefixes
      ])
      expect(await personSearchRepository.count(query)).toBe(4)
    })

    it('ranks studios by title tier, then works, then similarity', async () => {
      const { searchProducersRepository } = await import(
        '@search/repositories/search-producers'
      )
      const query = { query: 'zqvpierrot', page: 1, limit: 10 }
      const rows = await searchProducersRepository.getStudios(query)

      expect(rows.map(({ malId }) => malId)).toEqual([
        999_077_101, // exact
        999_077_105, // whole word, 4 works
        999_077_103, // whole word, 3 works, closer
        999_077_102, // whole word, 3 works
        999_077_104, // contains only, 5 works
      ])
      expect(await searchProducersRepository.countStudios(query)).toBe(5)
    })
  }
)
