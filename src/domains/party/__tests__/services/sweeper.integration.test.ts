/**
 * End-to-end test of the idle sweep against real Postgres and Dragonfly.
 *
 * @module domains/party/__tests__/services/sweeper.integration
 * @remarks
 * Opt-in: only runs when `RUN_DB_TESTS` is set. Self-seeding with a reserved id
 * (`party-swp-*`) removed in `afterAll`. The sweep lock is shared across the
 * whole Dragonfly, so the test clears it before running.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS
const OWNER = 'party-swp-owner'

describe.skipIf(!enabled)('party idle sweeper (integration)', () => {
  let pool: PgPool
  let rooms: typeof import('@party/services/room')['partyRoomService']
  let sweeper: typeof import('@party/services/sweeper')
  let events: typeof import('@party/events')
  let store: typeof import('@party/cache/playback-state')['playbackStateStore']
  let redis: typeof import('@lib/cache')['redis']

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query(
      `INSERT INTO "user" (id, name, email)
       VALUES ($1,'Swp','party-swp-owner@example.test') ON CONFLICT (id) DO NOTHING`,
      [OWNER]
    )
    ;({ partyRoomService: rooms } = await import('@party/services/room'))
    sweeper = await import('@party/services/sweeper')
    events = await import('@party/events')
    ;({ playbackStateStore: store } = await import(
      '@party/cache/playback-state'
    ))
    ;({ redis } = await import('@lib/cache'))
  })

  afterAll(async () => {
    sweeper.stopPartySweeper()
    await redis.del('party:sweeper:lock')
    await pool.query(`DELETE FROM "user" WHERE id = $1`, [OWNER])
    await pool.end()
    redis.disconnect()
  })

  it('closes an idle room, drops its state and tells the connected members', async () => {
    const { code } = await rooms.create(OWNER, {
      name: 'idle',
      accessType: 'public',
    })
    sweeper.stopPartySweeper()
    await store.set(code, {
      uid: 'item-1',
      status: 'playing',
      positionAt: { position: 1, wallClock: 1 },
      rate: 1,
    })
    const { getInitialEvents } = await rooms.authorizeStream(OWNER, code)
    const controller = new AbortController()
    const response = await events.createPartyEventStream({
      code,
      signal: controller.signal,
      getInitialEvents,
    })
    const reader =
      response.body?.getReader() as ReadableStreamDefaultReader<Uint8Array>
    const decoder = new TextDecoder()
    const next = async () => decoder.decode((await reader.read()).value)
    await next() // retry hint
    await next() // room snapshot
    await next() // members snapshot
    await next() // chat snapshot
    await next() // queue snapshot
    await next() // playback snapshot

    await pool.query(
      `UPDATE party_room SET last_activity_at = now() - interval '10 minutes' WHERE code = $1`,
      [code]
    )
    await redis.del('party:sweeper:lock')
    const closed = await sweeper.sweepIdleRooms()

    expect(closed).toContain(code)
    expect(await store.get(code)).toBeUndefined()
    expect(await next()).toContain('event: closed')
    expect(await next().catch(() => '')).toBe('')
    await expect(rooms.get(code, OWNER)).resolves.toMatchObject({
      isActive: false,
    })
    controller.abort()
  })

  it('leaves a recently active room alone and skips while the lock is held', async () => {
    const { code } = await rooms.create(OWNER, {
      name: 'busy',
      accessType: 'public',
    })
    sweeper.stopPartySweeper()
    await redis.del('party:sweeper:lock')

    expect(await sweeper.sweepIdleRooms()).not.toContain(code)
    expect(await rooms.get(code, OWNER)).toMatchObject({ isActive: true })

    await pool.query(
      `UPDATE party_room SET last_activity_at = now() - interval '10 minutes' WHERE code = $1`,
      [code]
    )
    // The previous sweep still holds the lock, so this one is a no-op.
    expect(await sweeper.sweepIdleRooms()).toEqual([])
    expect(await rooms.get(code, OWNER)).toMatchObject({ isActive: true })
  })
})
