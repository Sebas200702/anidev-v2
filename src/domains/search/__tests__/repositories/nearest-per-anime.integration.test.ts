/**
 * Integration test of the S24 nearest-hash-per-anime query against the dev
 * catalog (Black Clover franchise). Read-only.
 *
 * @remarks
 * Opt-in via `RUN_DB_TESTS`; needs hashed images for mal 34572 / 61967.
 *
 * Run: `RUN_DB_TESTS=1 bun x vitest run nearest-per-anime.integration`
 */
import { describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS
const FRANCHISE = [34572, 61967, 48585, 38768, 40031, 39864, 33950]

describe.skipIf(!enabled)('findNearestPerAnime (integration)', () => {
  async function load() {
    await import('dotenv/config')
    const { db } = await import('@db/client')
    const { sql } = await import('drizzle-orm')
    const { fromSignedInt64 } = await import('@lib/image-hash')
    const { imageHashRepository } = await import(
      '@search/repositories/image-hash'
    )
    const { rows } = await db.execute<{
      phash: string
      dhash: string
      src: string
    }>(sql`
      SELECT h.phash::text AS phash, h.dhash::text AS dhash, m.src
      FROM anime_media_hash h JOIN anime_media m ON m.id = h.media_id
      WHERE m.anime_id = 61967 AND h.status = 'ok' AND m.media_type = 'poster'
      ORDER BY m.id LIMIT 1`)
    const own = rows[0]
    return {
      repo: imageHashRepository,
      own,
      pair: own
        ? {
            phash: fromSignedInt64(BigInt(own.phash)),
            dhash: fromSignedInt64(BigInt(own.dhash)),
          }
        : null,
    }
  }

  it('returns one nearest row per anime, exact for the queried image', async () => {
    const { repo, own, pair } = await load()
    if (!(own && pair)) return
    const rows = await repo.findNearestPerAnime(FRANCHISE, [pair])
    const ids = rows.map((r) => r.animeId)
    expect(new Set(ids).size).toBe(ids.length)
    const mine = rows.find((r) => r.animeId === 61967)
    expect(mine?.phashDistance).toBe(0)
    expect(mine?.dhashDistance).toBe(0)
    for (const r of rows) {
      expect(FRANCHISE).toContain(r.animeId)
      expect(r.phashDistance).toBeGreaterThanOrEqual(0)
      expect(r.phashDistance).toBeLessThanOrEqual(64)
    }
  })

  it('takes the minimum over several query variants', async () => {
    const { repo, pair } = await load()
    if (!pair) return
    const far = { phash: ~pair.phash & 0xffffffffffffffffn, dhash: 0n }
    const [one, both] = await Promise.all([
      repo.findNearestPerAnime(FRANCHISE, [far]),
      repo.findNearestPerAnime(FRANCHISE, [far, pair]),
    ])
    const at = (rows: typeof one) =>
      rows.find((r) => r.animeId === 61967)?.phashDistance ?? 99
    expect(at(both)).toBe(0)
    expect(at(one)).toBeGreaterThan(0)
  })

  it('returns nothing for empty inputs', async () => {
    const { repo } = await load()
    expect(
      await repo.findNearestPerAnime([], [{ phash: 1n, dhash: 1n }])
    ).toEqual([])
    expect(await repo.findNearestPerAnime(FRANCHISE, [])).toEqual([])
  })
})
