/**
 * Integration: the total carried by a studios or magazines page equals the
 * count query, against a real Postgres.
 *
 * @module domains/search/__tests__/repositories/producer-page-total.integration
 * @remarks Opt-in (`RUN_DB_TESTS`); reads only.
 */
import { describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS
const page = { page: 1, limit: 3 }
const queries = [
  page,
  { ...page, query: 'shounen' },
  { ...page, minTitles: 50 },
]

describe.skipIf(!enabled)(
  'producer page totals (integration)',
  { timeout: 60_000 },
  () => {
    it.each(queries)('magazines and studios %j', async (query) => {
      const { searchProducersRepository: repo } = await import(
        '@search/repositories/search-producers'
      )
      const magazines = await repo.getMagazines(query)
      const studios = await repo.getStudios(query)

      expect(magazines[0]?.total ?? 0).toBe(await repo.countMagazines(query))
      expect(studios[0]?.total ?? 0).toBe(await repo.countStudios(query))
    })
  }
)
