/**
 * Integration test of the scene coverage SQL against a real Postgres (S29).
 *
 * @module domains/search/__tests__/repositories/scene-coverage-repository.integration
 */
import { afterAll, describe, expect, it } from 'vitest'
import { sql } from 'drizzle-orm'

const enabled = !!process.env.RUN_DB_TESTS
const ANIME = 2_000_000_001

const load = async () => ({
  ...(await import('@db/client')),
  repo: (await import('@search/repositories/scene-coverage'))
    .sceneCoverageRepository,
})

describe.skipIf(!enabled)('sceneCoverageRepository (real Postgres)', () => {
  afterAll(async () => {
    const { db } = await load()
    await db.execute(sql`DELETE FROM scene_coverage WHERE anime_id = ${ANIME}`)
  })

  it('merges overlapping and adjacent ranges and reads them back', async () => {
    const { repo } = await load()
    expect(await repo.getCovered(ANIME, 1)).toEqual([])
    await repo.unionRange(ANIME, 1, 0, 1000)
    await repo.unionRange(ANIME, 1, 2000, 3000)
    await repo.unionRange(ANIME, 1, 900, 1500)
    await repo.unionRange(ANIME, 1, 3000, 3500)
    expect(await repo.getCovered(ANIME, 1)).toEqual([
      { startMs: 0, endMs: 1500 },
      { startMs: 2000, endMs: 3500 },
    ])
  })

  it('reports no non-crowd frames for an unknown episode', async () => {
    const { repo } = await load()
    expect(await repo.hasNonCrowdFrames(ANIME, 99)).toBe(false)
  })
})
