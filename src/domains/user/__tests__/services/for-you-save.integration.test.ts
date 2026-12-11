/**
 * Integration tests for saving a "For you" mix as a playlist: cap safety under
 * parallel saves and cleanup of a half-built playlist, against a real Postgres.
 *
 * @module domains/user/__tests__/services/for-you-save.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`); self-seeding, see `for-you-mixes-fixture`. The cap
 * is the real `MAX_PLAYLISTS_PER_USER` (200).
 *
 * Run locally: `RUN_DB_TESTS=1 bun run vitest run for-you-save.integration`
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool, PoolClient } from 'pg'
import {
  FIXTURE_LOCK,
  cleanupFixture,
  playHistory,
  range,
  seedFixture,
  type FixtureArtists,
} from './for-you-mixes-fixture'

const enabled = !!process.env.RUN_DB_TESTS
const RUN = Date.now()
const CAP = 200

describe.skipIf(!enabled)('saving a for you mix (integration)', () => {
  let pool: PgPool
  let lock: PoolClient | undefined
  let artists: FixtureArtists | undefined
  let forYouService: typeof import('@user/services/for-you')['forYouService']
  let playlistRepository: typeof import('@user/repositories/playlist')['playlistRepository']
  const users: string[] = []

  const newUser = async (label: string) => {
    const id = `t6e-save-${label}-${RUN}`
    await pool.query(`INSERT INTO "user" (id, name, email) VALUES ($1,$1,$2)`, [
      id,
      `${id}@example.test`,
    ])
    users.push(id)
    await playHistory(pool, id)
    return id
  }

  const countPlaylists = async (userId: string) =>
    (
      await pool.query(
        'SELECT count(*)::int AS total FROM playlist WHERE user_id = $1',
        [userId]
      )
    ).rows[0].total as number

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 20 })
    lock = await pool.connect()
    await lock.query('SELECT pg_advisory_lock($1)', [FIXTURE_LOCK])
    forYouService = (await import('@user/services/for-you')).forYouService
    playlistRepository = (await import('@user/repositories/playlist'))
      .playlistRepository
    artists = await seedFixture(pool)
  })

  afterAll(async () => {
    if (!pool) return
    await cleanupFixture(pool, artists, users)
    await lock?.query('SELECT pg_advisory_unlock($1)', [FIXTURE_LOCK])
    lock?.release()
    await pool.end()
  })

  it('snapshots the mix tracks in order into a private playlist', async () => {
    const userId = await newUser('snapshot')
    const detail = await forYouService.getMix(userId, 'rediscover')
    const saved = await forYouService.saveMix(userId, 'rediscover')
    expect(saved).toMatchObject({
      name: 'Rediscover',
      visibility: 'private',
      sourcePlaylistId: null,
      trackCount: 5,
    })
    const { rows } = await pool.query(
      'SELECT music_id FROM playlist_track WHERE playlist_id = $1 ORDER BY position',
      [saved.id]
    )
    expect(rows.map((row) => row.music_id)).toEqual(
      detail.tracks.map((card) => card.id)
    )
    expect(rows.map((row) => row.music_id)).toEqual(range(607, 611))
  })

  it('never exceeds the cap under parallel saves from cap - 1', async () => {
    const userId = await newUser('cap')
    await pool.query(
      `INSERT INTO playlist (user_id, name) SELECT $1, 'filler ' || g FROM generate_series(1, $2) g`,
      [userId, CAP - 1]
    )
    const results = await Promise.allSettled(
      Array.from({ length: 6 }, () =>
        forYouService.saveMix(userId, 'on-repeat')
      )
    )
    const rejected = results.filter((result) => result.status === 'rejected')
    expect(
      results.filter((result) => result.status === 'fulfilled')
    ).toHaveLength(1)
    expect(
      rejected.map((r) => (r as PromiseRejectedResult).reason.code)
    ).toEqual(Array(5).fill('PLAYLIST_LIMIT_EXCEEDED'))
    expect(await countPlaylists(userId)).toBe(CAP)
    const { rows } = await pool.query(
      `SELECT count(*)::int AS total FROM playlist p WHERE user_id = $1
       AND NOT EXISTS (SELECT 1 FROM playlist_track t WHERE t.playlist_id = p.id)
       AND name NOT LIKE 'filler %'`,
      [userId]
    )
    expect(rows[0].total).toBe(0)
  })

  it('leaves no playlist behind when appending a track fails', async () => {
    const userId = await newUser('failure')
    const original = playlistRepository.addTrack
    let calls = 0
    playlistRepository.addTrack = async (...args) => {
      if (++calls === 3) throw new Error('injected failure')
      return original(...args)
    }
    try {
      await expect(forYouService.saveMix(userId, 'on-repeat')).rejects.toThrow(
        'injected failure'
      )
    } finally {
      playlistRepository.addTrack = original
    }
    expect(await countPlaylists(userId)).toBe(0)
    const { rows } = await pool.query(
      `SELECT count(*)::int AS total FROM playlist_track t
       WHERE NOT EXISTS (SELECT 1 FROM playlist p WHERE p.id = t.playlist_id)`
    )
    expect(rows[0].total).toBe(0)
  })

  it('answers PLAYLIST_NOT_FOUND for a key outside the current set', async () => {
    const userId = await newUser('unknown')
    await expect(
      forYouService.saveMix(userId, 'taste:genre:999999999')
    ).rejects.toMatchObject({ code: 'PLAYLIST_NOT_FOUND' })
    expect(await countPlaylists(userId)).toBe(0)
  })
})
