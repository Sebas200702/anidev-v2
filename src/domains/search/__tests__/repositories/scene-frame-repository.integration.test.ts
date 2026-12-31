/**
 * Integration tests for the banded scene-frame lookup against a real Postgres.
 *
 * @remarks
 * Opt-in via `RUN_DB_TESTS`; needs migration 0040 applied. Inserts throwaway
 * anime/frame rows (ids >= 990_100_000) and removes them afterwards.
 *
 * Run: `RUN_DB_TESTS=1 bun x vitest run scene-frame-repository.integration`
 */
import type { Pool as PoolType } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS
const SAFE = 990_100_001
const OTHER = 990_100_002
const ADULT = 990_100_003
const P = 0x8123456789abcdefn
const D = 0x0fedcba987654321n
const ALL = 0xffffffffffffffffn

const signed = (v: bigint) => BigInt.asIntN(64, v).toString()

describe.skipIf(!enabled)('sceneFrameRepository (integration)', () => {
  let repo: (typeof import('@search/repositories/scene-frame'))['sceneFrameRepository']
  let pool: PoolType

  const addFrame = (
    animeId: number,
    episode: number,
    ptsMs: number,
    p: bigint,
    d: bigint,
    segment: string | null = null
  ) =>
    pool.query(
      `insert into scene_frame (anime_id, episode, pts_ms, phash, dhash, segment)
       values ($1,$2,$3,$4,$5,$6)`,
      [animeId, episode, ptsMs, signed(p), signed(d), segment]
    )

  beforeAll(async () => {
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query('delete from anime where mal_id = any($1)', [
      [SAFE, OTHER, ADULT],
    ])
    await pool.query(
      `insert into anime (mal_id, title) values ($1,'scene-test safe'),($2,'scene-test other'),($3,'scene-test adult')`,
      [SAFE, OTHER, ADULT]
    )
    // is_adult is trigger-derived: force it after insert.
    await pool.query(
      'update anime set is_adult = (mal_id = $1) where mal_id = any($2)',
      [ADULT, [SAFE, OTHER, ADULT]]
    )
    await addFrame(SAFE, 1, 1000, P, D) // distance 0
    await addFrame(SAFE, 1, 2000, P ^ 0b111n, D ^ 0b1n) // 4
    await addFrame(OTHER, 3, 5000, P ^ 0b11n, D) // 2
    // Shares only the last band (b7, the top 16 bits of dHash): 8 + 8 + ...
    await addFrame(OTHER, 4, 9000, ~P & ALL, D ^ 0x0000ffffffffffffn) // far
    // No band in common with the query.
    await addFrame(OTHER, 5, 100, ~P & ALL, ~D & ALL)
    await addFrame(OTHER, 6, 7000, P ^ 0b111111n, D, 'op') // opening frame, 6
    await addFrame(ADULT, 1, 1000, P, D) // exact, but adult
    repo = (await import('@search/repositories/scene-frame'))
      .sceneFrameRepository
  })

  afterAll(async () => {
    await pool.query('delete from anime where mal_id = any($1)', [
      [SAFE, OTHER, ADULT],
    ])
    await pool.end()
  })

  it('stores the band columns the lookup relies on', async () => {
    const { rows } = await pool.query(
      `select b0,b1,b2,b3,b4,b5,b6,b7 from scene_frame where anime_id=$1 and pts_ms=1000`,
      [SAFE]
    )
    const { sceneBandValues } = await import('@search/repositories/scene-frame')
    expect(Object.values(rows[0])).toEqual(sceneBandValues(P, D))
  })

  it('re-ranks candidates exactly by combined Hamming distance', async () => {
    const hits = await repo.findNearest({ phash: P, dhash: D, limit: 10 })
    const mine = hits.filter((h) => [SAFE, OTHER].includes(h.animeId))
    expect(
      mine.slice(0, 3).map((h) => [h.animeId, h.ptsMs, h.distance])
    ).toEqual([
      [SAFE, 1000, 0],
      [OTHER, 5000, 2],
      [SAFE, 2000, 4],
    ])
  })

  it('returns a farther row only when it shares a band, and never a row with none', async () => {
    const hits = await repo.findNearest({
      phash: P,
      dhash: D,
      limit: 1_000_000,
    })
    const pts = hits.filter((h) => h.animeId === OTHER).map((h) => h.ptsMs)
    expect(pts).toContain(9000)
    expect(pts).not.toContain(100)
    const far = hits.find((h) => h.ptsMs === 9000)
    expect(far?.distance).toBeGreaterThan(7)
  })

  it('returns the op/ed tag of a frame and omits it on the others (S22)', async () => {
    const hits = await repo.findNearest({ phash: P, dhash: D, limit: 100 })
    expect(hits.find((h) => h.ptsMs === 7000)?.segment).toBe('op')
    const plain = hits.find((h) => h.ptsMs === 1000 && h.animeId === SAFE)
    expect(plain).toBeDefined()
    expect('segment' in (plain as object)).toBe(false)
  })

  it('rejects a segment other than op / ed', async () => {
    await expect(addFrame(SAFE, 9, 1, P, D, 'xx')).rejects.toThrow(
      /scene_frame_segment_chk/
    )
  })

  it('excludes adult anime', async () => {
    const hits = await repo.findNearest({ phash: P, dhash: D, limit: 100 })
    expect(hits.some((h) => h.animeId === ADULT)).toBe(false)
  })

  it('caps the result at the limit', async () => {
    const hits = await repo.findNearest({ phash: P, dhash: D, limit: 2 })
    expect(hits).toHaveLength(2)
    expect(hits[0].distance).toBeLessThanOrEqual(hits[1].distance)
  })
})
