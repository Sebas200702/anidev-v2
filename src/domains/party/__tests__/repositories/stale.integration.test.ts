/**
 * Integration tests for finding people who are gone.
 *
 * @module domains/party/__tests__/repositories/stale.integration
 * @remarks
 * Opt-in: only runs when `RUN_DB_TESTS` is set against a real Postgres with
 * migrations applied. Self-seeding with reserved ids (`party-stale-*`) removed
 * in `afterAll`.
 */
import {
  AWAY_GRACE_SECONDS,
  HOST_GRACE_SECONDS,
  MEMBER_GRACE_SECONDS,
} from '@party/constants'
import type { Pool as PgPool } from 'pg'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS
const HOST = 'party-stale-host'
const GUEST = 'party-stale-guest'

describe.skipIf(!enabled)('people who are gone (integration)', () => {
  let pool: PgPool
  let repositories: typeof import('@party/repositories/member')
  let roomId: number

  const silent = (userId: string, seconds: number) =>
    pool.query(
      `UPDATE party_member
          SET last_seen_at = now() - make_interval(secs => $3)
        WHERE room_id = $1 AND user_id = $2`,
      [roomId, userId, seconds]
    )
  const findStale = async () =>
    (await repositories.memberStaleRepository.findStale())
      .filter((member) => member.roomId === roomId)
      .map(({ userId }) => userId)
  const clean = () =>
    pool.query(`DELETE FROM "user" WHERE id IN ($1, $2)`, [HOST, GUEST])

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    repositories = await import('@party/repositories/member')
    await clean()
    for (const id of [HOST, GUEST])
      await pool.query(
        `INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at)
         VALUES ($1, $1, $1 || '@example.test', false, now(), now())`,
        [id]
      )
    const { roomRepository } = await import('@party/repositories/room')
    const { code } = await roomRepository.create({
      ownerId: HOST,
      name: 'stale',
      accessType: 'public',
    })
    const { rows } = await pool.query(
      'SELECT id FROM party_room WHERE code = $1',
      [code]
    )
    roomId = Number(rows[0].id)
  })
  beforeEach(async () => {
    await repositories.memberRepository.join(roomId, GUEST)
    await silent(HOST, 0)
    await silent(GUEST, 0)
  })
  afterAll(async () => {
    await clean()
    await pool.end()
  })

  it('waits longer for the host, and lists them last', async () => {
    await silent(HOST, MEMBER_GRACE_SECONDS + 5)
    await silent(GUEST, MEMBER_GRACE_SECONDS + 5)
    expect(await findStale()).toEqual([GUEST])
    await silent(HOST, HOST_GRACE_SECONDS + 5)
    expect(await findStale()).toEqual([GUEST, HOST])
  })

  it('leaves whoever closed the page a short while', async () => {
    const { memberStaleRepository } = repositories
    await memberStaleRepository.markAway(roomId, GUEST)
    expect(await findStale()).toEqual([])
    await pool.query(
      `UPDATE party_member SET last_seen_at = last_seen_at - make_interval(secs => $2)
        WHERE room_id = $1`,
      [roomId, AWAY_GRACE_SECONDS + 1]
    )
    expect(await findStale()).toEqual([GUEST])
  })

  it('refreshes many at once and tells who is really inside', async () => {
    await silent(HOST, HOST_GRACE_SECONDS + 5)
    await silent(GUEST, MEMBER_GRACE_SECONDS + 5)
    await pool.query(
      `UPDATE party_room SET last_activity_at = now() - interval '1 hour' WHERE id = $1`,
      [roomId]
    )
    const seen = await repositories.memberSeenRepository.touchAll([
      { roomId, userId: HOST },
      { roomId, userId: GUEST },
      { roomId, userId: 'party-stale-nobody' },
    ])
    expect(seen.map(({ userId }) => userId).sort()).toEqual([GUEST, HOST])
    expect(await findStale()).toEqual([])
    const { rows } = await pool.query(
      `SELECT last_activity_at > now() - interval '1 minute' AS fresh FROM party_room WHERE id = $1`,
      [roomId]
    )
    expect(rows[0].fresh).toBe(true)
  })

  it('spares someone who was heard of again meanwhile', async () => {
    const { memberRepository } = repositories
    await memberRepository.leave(roomId, GUEST, true)
    expect(await memberRepository.findRole(roomId, GUEST)).toBe('listener')
    await silent(GUEST, MEMBER_GRACE_SECONDS + 5)
    await memberRepository.leave(roomId, GUEST, true)
    expect(await memberRepository.findRole(roomId, GUEST)).toBeUndefined()
  })
})
