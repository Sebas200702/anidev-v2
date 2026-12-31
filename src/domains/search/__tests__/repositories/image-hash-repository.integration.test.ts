/**
 * Integration tests for the image-hash repository against a real Postgres.
 *
 * @remarks
 * Opt-in via `RUN_DB_TESTS`; needs migration 0036 applied. Inserts throwaway
 * anime/media/hash rows (ids >= 990_000_000) and removes them afterwards.
 *
 * Run: `RUN_DB_TESTS=1 bun x vitest run image-hash-repository.integration`
 */
import type { Pool as PoolType } from 'pg'
import { PERCEPTUAL_EXCLUDED_MEDIA_TYPES } from '@search/repositories/image-hash/excluded-media-types'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS
const SAFE = 990_000_001
const ADULT = 990_000_002
const URL_SAFE = 'https://test.invalid/hash/safe.jpg'
const URL_ADULT = 'https://test.invalid/hash/adult.jpg'
const SHA = 'f'.repeat(64)
const P = 0x8000000000000000n | 0b1010n // top bit set
const D = 0x00ff00ff00ff00ffn

describe.skipIf(!enabled)('imageHashRepository (integration)', () => {
  let repo: (typeof import('@search/repositories/image-hash'))['imageHashRepository']
  let pool: PoolType
  const media: Record<string, number> = {}

  const addMedia = async (animeId: number, src: string, type = 'poster') => {
    const { rows } = await pool.query(
      `insert into anime_media (anime_id, media_type, src) values ($1,$2,$3) returning id`,
      [animeId, type, src]
    )
    return rows[0].id as number
  }
  const addHash = (
    id: number,
    animeId: number,
    src: string,
    p: bigint,
    d: bigint
  ) =>
    pool.query(
      `insert into anime_media_hash (media_id, anime_id, src, status, sha256, phash, dhash, hash_version)
       values ($1,$2,$3,'ok',$4,$5,$6,1)`,
      [
        id,
        animeId,
        src,
        SHA,
        BigInt.asIntN(64, p).toString(),
        BigInt.asIntN(64, d).toString(),
      ]
    )

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query('delete from anime where mal_id = any($1)', [
      [SAFE, ADULT],
    ])
    await pool.query(
      `insert into anime (mal_id, title, is_adult) values ($1,'hash-test safe',false),($2,'hash-test adult',true)
       on conflict (mal_id) do nothing`,
      [SAFE, ADULT]
    )
    // is_adult is trigger-derived: force it after insert.
    await pool.query(
      'update anime set is_adult = (mal_id = $1) where mal_id = any($2)',
      [ADULT, [SAFE, ADULT]]
    )
    media.exact = await addMedia(SAFE, URL_SAFE)
    media.near1 = await addMedia(SAFE, `${URL_SAFE}?n1`)
    media.near2 = await addMedia(SAFE, `${URL_SAFE}?n2`)
    media.far = await addMedia(SAFE, `${URL_SAFE}?far`)
    media.adult = await addMedia(ADULT, URL_ADULT)
    await addHash(media.exact, SAFE, URL_SAFE, P, D)
    await addHash(media.near1, SAFE, `${URL_SAFE}?n1`, P ^ 0b11n, D ^ 0b1n) // 2 / 1
    await addHash(media.near2, SAFE, `${URL_SAFE}?n2`, P ^ 0b11n, D ^ 0b111n) // 2 / 3
    await addHash(
      media.far,
      SAFE,
      `${URL_SAFE}?far`,
      ~P & 0xffffffffffffffffn,
      D
    )
    await addHash(media.adult, ADULT, URL_ADULT, P, D)
    for (const type of ['icon', 'clearart', 'clearlogo']) {
      const src = `${URL_SAFE}?${type}`
      media[type] = await addMedia(SAFE, src, type)
      await addHash(media[type], SAFE, src, P, D)
    }
    repo = (await import('@search/repositories/image-hash')).imageHashRepository
  })

  afterAll(async () => {
    await pool.query('delete from anime where mal_id = any($1)', [
      [SAFE, ADULT],
    ])
    await pool.end()
  })

  it('finds exact sha256 matches and hides adult anime', async () => {
    const rows = await repo.findBySha256(SHA)
    const ids = rows.map((r) => r.mediaId)
    expect(ids).toContain(media.exact)
    expect(ids).not.toContain(media.adult)
    expect(rows[0]).toMatchObject({ animeId: SAFE, mediaType: 'poster' })
  })

  it('finds by exact src, excluding adult anime', async () => {
    expect((await repo.findBySrc(URL_SAFE)).map((r) => r.mediaId)).toEqual([
      media.exact,
    ])
    expect(await repo.findBySrc(URL_ADULT)).toEqual([])
    expect(await repo.findBySrc(`${URL_SAFE}x`)).toEqual([])
  })

  it('orders nearest by pHash then dHash distance and respects the cap', async () => {
    const rows = await repo.findNearest({
      phash: P,
      dhash: D,
      maxPhashDistance: 4,
      limit: 10,
    })
    const mine = rows.filter((r) => r.animeId === SAFE)
    expect(
      mine.map((r) => [r.mediaId, r.phashDistance, r.dhashDistance])
    ).toEqual([
      [media.exact, 0, 0],
      [media.near1, 2, 1],
      [media.near2, 2, 3],
    ])
    expect(rows.map((r) => r.mediaId)).not.toContain(media.adult)
    expect(rows.map((r) => r.mediaId)).not.toContain(media.far)
    expect(
      await repo.findNearest({
        phash: P,
        dhash: D,
        maxPhashDistance: 4,
        limit: 1,
      })
    ).toHaveLength(1)
  })

  it('skips icon / clearart / clearlogo rows in findNearest only', async () => {
    const rows = await repo.findNearest({
      phash: P,
      dhash: D,
      maxPhashDistance: 4,
      limit: 50,
    })
    const ids = rows.map((r) => r.mediaId)
    for (const type of PERCEPTUAL_EXCLUDED_MEDIA_TYPES) {
      expect(ids).not.toContain(media[type])
    }
    expect(ids).toContain(media.exact)
    // exact lookups still return every type
    const bySha = (await repo.findBySha256(SHA)).map((r) => r.mediaId)
    for (const type of PERCEPTUAL_EXCLUDED_MEDIA_TYPES) {
      expect(bySha).toContain(media[type])
    }
    const bySrc = await repo.findBySrc(`${URL_SAFE}?icon`)
    expect(bySrc.map((r) => r.mediaId)).toEqual([media.icon])
  })
})
