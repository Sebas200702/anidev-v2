/**
 * Integration tests for the room revision compare-and-set.
 *
 * @module domains/party/__tests__/repositories/revision.integration
 * @remarks
 * Opt-in: only runs when `RUN_DB_TESTS` is set against a real Postgres with
 * migrations applied. Self-seeding with a reserved id (`party-rev-*`) removed in
 * `afterAll`. The race test is the point: only real row locking can show that
 * concurrent commands built on the same revision cannot both win.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS
const OWNER = 'party-rev-owner'

describe.skipIf(!enabled)('party room revision (integration)', () => {
  let pool: PgPool
  let roomRepository: typeof import('@party/repositories/room')['roomRepository']
  let revision: typeof import('@party/repositories/room')['roomRevisionRepository']

  const newRoom = async () => {
    const room = await roomRepository.create({
      ownerId: OWNER,
      name: 'revision room',
      accessType: 'public',
    })
    const found = await roomRepository.findWithSecretByCode(room.code)
    return found?.id as number
  }

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query(
      `INSERT INTO "user" (id, name, email)
       VALUES ($1,'Rev','party-rev-owner@example.test') ON CONFLICT (id) DO NOTHING`,
      [OWNER]
    )
    ;({ roomRepository, roomRevisionRepository: revision } = await import(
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

  it('advances from the expected revision and returns the new one', async () => {
    const id = await newRoom()

    expect(await revision.advance(id, 0)).toBe(1)
    expect(await revision.advance(id, 1)).toBe(2)
    expect(await revision.current(id)).toBe(2)
  })

  it('refuses a stale base without changing anything', async () => {
    const id = await newRoom()
    await revision.advance(id, 0)

    expect(await revision.advance(id, 0)).toBeUndefined()
    expect(await revision.current(id)).toBe(1)
  })

  it('lets exactly one of many concurrent commands win', async () => {
    const id = await newRoom()

    const results = await Promise.all(
      Array.from({ length: 8 }, () => revision.advance(id, 0))
    )

    expect(results.filter((r) => r === 1)).toHaveLength(1)
    expect(results.filter((r) => r === undefined)).toHaveLength(7)
    expect(await revision.current(id)).toBe(1)
  })

  it('refreshes the room activity used by the idle sweeper', async () => {
    const id = await newRoom()
    const read = async () =>
      (
        await pool.query(
          'SELECT last_activity_at AS a FROM party_room WHERE id = $1',
          [id]
        )
      ).rows[0].a as Date
    const before = await read()
    await new Promise((r) => setTimeout(r, 15))

    await revision.advance(id, 0)

    expect((await read()) > before).toBe(true)
  })

  it('does not advance a closed room', async () => {
    const id = await newRoom()
    await pool.query('UPDATE party_room SET is_active = false WHERE id = $1', [
      id,
    ])

    expect(await revision.advance(id, 0)).toBeUndefined()
  })

  it('reads undefined for an unknown room', async () => {
    expect(await revision.current(2_147_000_000)).toBeUndefined()
  })
})
