/**
 * Integration: the total carried by a studios or magazines page equals the
 * count query, against a real Postgres.
 *
 * @module domains/search/__tests__/repositories/producer-page-total.integration
 * @remarks Opt-in (`RUN_DB_TESTS`); seeds one studio and one magazine in a
 * reserved id range and removes them.
 */
import { sql } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS
const page = { page: 1, limit: 3 }
const queries = [page, { ...page, query: 'vrelmox' }, { ...page, minTitles: 1 }]

const SEED = { studio: 999_042_001, magazine: 999_042_002, work: 999_042_003 }

const load = async () => ({
  db: (await import('@db/client')).db,
  repo: (await import('@search/repositories/search-producers'))
    .searchProducersRepository,
})

const remove = async () => {
  const { db } = await load()
  await db.execute(sql`DELETE FROM anime WHERE mal_id = ${SEED.work}`)
  await db.execute(sql`DELETE FROM manga WHERE mal_id = ${SEED.work}`)
  await db.execute(sql`DELETE FROM producer
    WHERE mal_id IN (${SEED.studio}, ${SEED.magazine})`)
}

const seed = async () => {
  const { db } = await load()
  await remove()
  await db.execute(sql`INSERT INTO producer (mal_id)
    VALUES (${SEED.studio}), (${SEED.magazine})`)
  await db.execute(sql`INSERT INTO producer_title (producer_id, type, title)
    VALUES (${SEED.studio}, 'Default', 'Vrelmox Studio'),
      (${SEED.magazine}, 'Default', 'Vrelmox Weekly')`)
  await db.execute(sql`INSERT INTO anime (mal_id, title, type)
    VALUES (${SEED.work}, 'Vrelmox Show', 'TV')`)
  await db.execute(sql`INSERT INTO manga (mal_id, title, serialization)
    VALUES (${SEED.work}, 'Vrelmox Comic', 'Vrelmox Weekly')`)
  await db.execute(sql`INSERT INTO anime_producer (anime_id, producer_id, role)
    VALUES (${SEED.work}, ${SEED.studio}, 'studio')`)
  await db.execute(sql`INSERT INTO manga_producer (manga_id, producer_id, role)
    VALUES (${SEED.work}, ${SEED.magazine}, 'serialization')`)
}

describe.skipIf(!enabled)(
  'producer page totals (integration)',
  { timeout: 60_000 },
  () => {
    beforeAll(seed)
    afterAll(remove)

    it.each(queries)('magazines and studios %j', async (query) => {
      const { repo } = await load()
      const magazines = await repo.getMagazines(query)
      const studios = await repo.getStudios(query)

      expect(magazines.length).toBeGreaterThan(0)
      expect(studios.length).toBeGreaterThan(0)
      expect(magazines[0]?.total ?? 0).toBe(await repo.countMagazines(query))
      expect(studios[0]?.total ?? 0).toBe(await repo.countStudios(query))
    })
  }
)
