/**
 * Integration tests for the "For you" mix selection (taste, on-repeat,
 * discovery, rediscover, anime) against a real Postgres.
 *
 * @module domains/user/__tests__/services/for-you-mixes.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`); self-seeding, see `for-you-mixes-fixture`. Every case
 * uses its own user because the mix set is cached per user in Redis for 300 s.
 *
 * Run locally: `RUN_DB_TESTS=1 bun run vitest run for-you-mixes.integration`
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool, PoolClient } from 'pg'
import {
  ADULT_TRACK,
  FIXTURE_LOCK,
  UNPLAYABLE_TRACK,
  W_TRACKS,
  X_TRACKS,
  Z_TRACKS,
  addPlays,
  cleanupFixture,
  playHistory,
  range,
  seedFixture,
  type FixtureArtists,
} from './for-you-mixes-fixture'

const enabled = !!process.env.RUN_DB_TESTS
const RUN = Date.now()

describe.skipIf(!enabled)('for you mixes (integration)', () => {
  let pool: PgPool
  let lock: PoolClient | undefined
  let artists: FixtureArtists | undefined
  let forYouService: typeof import('@user/services/for-you')['forYouService']
  const users: string[] = []

  const newUser = async (label: string) => {
    const id = `t6e-${label}-${RUN}`
    await pool.query(`INSERT INTO "user" (id, name, email) VALUES ($1,$1,$2)`, [
      id,
      `${id}@example.test`,
    ])
    users.push(id)
    return id
  }

  const mixesOf = async (userId: string) => {
    const { mixes } = await forYouService.list(userId)
    const entries = await Promise.all(
      mixes.map(async (mix) => {
        const detail = await forYouService.getMix(userId, mix.key)
        expect(detail.mix.trackCount).toBe(mix.trackCount)
        return [mix.key, detail.tracks.map((card) => card.id)] as const
      })
    )
    return Object.fromEntries(entries) as Record<string, number[]>
  }

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    lock = await pool.connect()
    await lock.query('SELECT pg_advisory_lock($1)', [FIXTURE_LOCK])
    forYouService = (await import('@user/services/for-you')).forYouService
    artists = await seedFixture(pool)
  })

  afterAll(async () => {
    if (!pool) return
    await cleanupFixture(pool, artists, users)
    await lock?.query('SELECT pg_advisory_unlock($1)', [FIXTURE_LOCK])
    lock?.release()
    await pool.end()
  })

  it('builds every kind from one history, distinct, playable and non-adult', async () => {
    const userId = await newUser('history')
    await playHistory(pool, userId)
    const mixes = await mixesOf(userId)
    const { x, y, z, w } = artists as FixtureArtists

    // Artist Y shares all of its tracks with X (> 50%): skipped. W has 4: omitted.
    const taste = Object.keys(mixes).filter((key) => key.startsWith('taste:'))
    expect(taste).toEqual([`taste:artist:${x}`, `taste:artist:${z}`])
    expect(mixes[`taste:artist:${y}`]).toBeUndefined()
    expect(mixes[`taste:artist:${w}`]).toBeUndefined()
    const own = new Set(range(601, 611))
    const xMix = mixes[`taste:artist:${x}`] as number[]
    expect(xMix).toHaveLength(X_TRACKS.length)
    expect(xMix.slice(0, 11).every((id) => own.has(id))).toBe(true)
    expect(mixes[`taste:artist:${z}`]).toEqual(Z_TRACKS)

    // >= 2 plays in 28 days: 601 (3 plays) first, then 602-605 by id; 606 has one.
    expect(mixes['on-repeat']).toEqual(range(601, 605))
    // >= 3 plays in total and none in 30 days.
    expect(mixes.rediscover).toEqual(range(607, 611))
    // Never played, affine to X / A / Z / C; never adult or unplayable.
    const allowed = new Set([
      ...range(612, 618),
      ...range(702, 705),
      ...W_TRACKS,
    ])
    expect(mixes.discovery?.length).toBeGreaterThanOrEqual(5)
    expect(mixes.discovery?.every((id) => allowed.has(id))).toBe(true)
    expect(
      Object.keys(mixes).filter((key) => key.startsWith('anime:'))
    ).toHaveLength(2)

    for (const ids of Object.values(mixes)) {
      expect(ids).not.toContain(ADULT_TRACK)
      expect(ids).not.toContain(UNPLAYABLE_TRACK)
      expect(new Set(ids).size).toBe(ids.length)
      expect(ids.length).toBeLessThanOrEqual(30)
    }
    expect(mixes.popular).toBeUndefined()

    const twin = await newUser('history-twin')
    await playHistory(pool, twin)
    expect(await mixesOf(twin)).toEqual(mixes)
  })

  it('omits mixes under 5 tracks and keeps a list/detail/save set stable within the cache window', async () => {
    const userId = await newUser('short')
    for (const id of range(601, 604)) await addPlays(pool, userId, id, 1, 2)
    const first = await mixesOf(userId)
    expect(first['on-repeat']).toBeUndefined() // 4 tracks only

    await addPlays(pool, userId, X_TRACKS[10] as number, 0, 5)
    expect(await mixesOf(userId)).toEqual(first) // cached set, not recomputed
  })

  it('an old-only history yields rediscover but neither on-repeat nor taste', async () => {
    const userId = await newUser('old')
    for (const id of range(601, 605)) await addPlays(pool, userId, id, 200, 3)
    expect(await mixesOf(userId)).toEqual({ rediscover: range(601, 605) })
  })
})
