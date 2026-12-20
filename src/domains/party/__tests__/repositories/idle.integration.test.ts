/**
 * Integration tests for closing idle party rooms.
 *
 * @module domains/party/__tests__/repositories/idle.integration
 * @remarks
 * Opt-in: only runs when `RUN_DB_TESTS` is set against a real Postgres with
 * migrations applied. Self-seeding with a reserved id (`party-idle-*`) removed
 * in `afterAll`.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS
const OWNER = 'party-idle-owner'

describe.skipIf(!enabled)('party idle rooms (integration)', () => {
  let pool: PgPool
  let roomRepository: typeof import('@party/repositories/room')['roomRepository']
  let idle: typeof import('@party/repositories/room')['roomIdleRepository']

  const newRoom = async (idleSeconds: number) => {
    const { code } = await roomRepository.create({
      ownerId: OWNER,
      name: 'idle',
      accessType: 'public',
    })
    await pool.query(
      `UPDATE party_room
          SET last_activity_at = now() - make_interval(secs => $2)
        WHERE code = $1`,
      [code, idleSeconds]
    )
    return code
  }
  const isActive = async (code: string) =>
    (await roomRepository.findPublicByCode(code))?.isActive

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query(
      `INSERT INTO "user" (id, name, email)
       VALUES ($1,'Idle','party-idle-owner@example.test') ON CONFLICT (id) DO NOTHING`,
      [OWNER]
    )
    ;({ roomRepository, roomIdleRepository: idle } = await import(
      '@party/repositories/room'
    ))
  })

  // Rooms are capped per owner: free the slots between tests.
  afterEach(async () => {
    await pool.query(
      `UPDATE party_room SET is_active = false WHERE owner_id = $1`,
      [OWNER]
    )
  })

  afterAll(async () => {
    await pool.query(`DELETE FROM "user" WHERE id = $1`, [OWNER])
    await pool.end()
  })

  it('closes only rooms idle longer than the window and returns their codes', async () => {
    const stale = await newRoom(600)
    const fresh = await newRoom(10)

    const closed = await idle.closeIdle(300)

    expect(closed).toContain(stale)
    expect(closed).not.toContain(fresh)
    expect(await isActive(stale)).toBe(false)
    expect(await isActive(fresh)).toBe(true)
  })

  it('reports a room only once', async () => {
    const stale = await newRoom(900)

    expect(await idle.closeIdle(300)).toContain(stale)
    expect(await idle.closeIdle(300)).not.toContain(stale)
  })

  it('keeps a room alive when something refreshed its activity', async () => {
    const code = await newRoom(900)
    await pool.query(
      'UPDATE party_room SET last_activity_at = now() WHERE code = $1',
      [code]
    )

    expect(await idle.closeIdle(300)).not.toContain(code)
    expect(await isActive(code)).toBe(true)
  })
})
