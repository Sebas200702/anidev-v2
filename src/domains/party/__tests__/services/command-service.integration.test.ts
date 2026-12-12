/**
 * End-to-end test of the command sequencer against real Postgres and Dragonfly.
 *
 * @module domains/party/__tests__/services/command-service.integration
 * @remarks
 * Opt-in: only runs when `RUN_DB_TESTS` is set. Self-seeding with reserved ids
 * (`party-cmd-*`) removed in `afterAll`. Proves ordering under a real race,
 * idempotent retries, role enforcement and that the SSE stream carries the
 * sequenced commands with the server-computed playback state.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS
const HOST = 'party-cmd-host'
const DJ = 'party-cmd-dj'
const LISTENER = 'party-cmd-listener'

describe.skipIf(!enabled)('party command service (integration)', () => {
  let pool: PgPool
  let rooms: typeof import('@party/services/room')['partyRoomService']
  let commands: typeof import('@party/services/command')['partyCommandService']
  let events: typeof import('@party/events')
  let store: typeof import('@party/cache/playback-state')['playbackStateStore']

  const newRoom = async () => {
    const { code } = await rooms.create(HOST, {
      name: 'cmd',
      accessType: 'public',
    })
    await rooms.join(DJ, code)
    await rooms.join(LISTENER, code)
    await rooms.setRole(HOST, code, DJ, 'dj')
    return code
  }

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query(
      `INSERT INTO "user" (id, name, email) VALUES
         ($1,'H','party-cmd-host@example.test'),
         ($2,'D','party-cmd-dj@example.test'),
         ($3,'L','party-cmd-listener@example.test')
       ON CONFLICT (id) DO NOTHING`,
      [HOST, DJ, LISTENER]
    )
    ;({ partyRoomService: rooms } = await import('@party/services/room'))
    ;({ partyCommandService: commands } = await import(
      '@party/services/command'
    ))
    events = await import('@party/events')
    ;({ playbackStateStore: store } = await import(
      '@party/cache/playback-state'
    ))
  })

  afterAll(async () => {
    await pool.query(`DELETE FROM "user" WHERE id = ANY($1)`, [
      [HOST, DJ, LISTENER],
    ])
    await pool.end()
    const { redis } = await import('@lib/cache')
    redis.disconnect()
  })

  it('sequences commands, stores the server-computed state and enforces roles', async () => {
    const code = await newRoom()

    const play = await commands.submit(HOST, code, {
      id: 'a1',
      baseRevision: 0,
      type: 'setCurrent',
      payload: { uid: 'item-1' },
    })
    const pause = await commands.submit(DJ, code, {
      id: 'a2',
      baseRevision: 1,
      type: 'seek',
      payload: { position: 90 },
    })

    expect([play.revision, pause.revision]).toEqual([1, 2])
    expect(await store.get(code)).toMatchObject({
      uid: 'item-1',
      status: 'paused',
      positionAt: { position: 90 },
    })
    await expect(
      commands.submit(LISTENER, code, {
        id: 'a3',
        baseRevision: 2,
        type: 'play',
      })
    ).rejects.toMatchObject({ code: 'AUTH_FORBIDDEN' })
    await expect(
      commands.submit(DJ, code, {
        id: 'a4',
        baseRevision: 2,
        type: 'queue',
        payload: { op: 'clear' },
      })
    ).resolves.toMatchObject({ revision: 3 })
  })

  it('answers a retried id with the original revision and applies it once', async () => {
    const code = await newRoom()
    const command = { id: 'dup', baseRevision: 0, type: 'play' } as const

    const first = await commands.submit(HOST, code, command)
    const retry = await commands.submit(HOST, code, command)

    expect(first).toEqual({ revision: 1, isDuplicate: false })
    expect(retry).toEqual({ revision: 1, isDuplicate: true })
    const { rows } = await pool.query(
      'SELECT revision FROM party_room WHERE code = $1',
      [code]
    )
    expect(rows[0].revision).toBe(1)
  })

  it('rejects a stale base with the current revision', async () => {
    const code = await newRoom()
    await commands.submit(HOST, code, {
      id: 's1',
      baseRevision: 0,
      type: 'play',
    })

    await expect(
      commands.submit(DJ, code, { id: 's2', baseRevision: 0, type: 'pause' })
    ).rejects.toMatchObject({
      code: 'PARTY_STALE_REVISION',
      details: { currentRevision: 1 },
    })
    // The rejected id is free again once rebased.
    await expect(
      commands.submit(DJ, code, { id: 's2', baseRevision: 1, type: 'pause' })
    ).resolves.toMatchObject({ revision: 2 })
  })

  it('lets exactly one of many concurrent commands win the same revision', async () => {
    const code = await newRoom()

    const settled = await Promise.allSettled(
      Array.from({ length: 6 }, (_, i) =>
        commands.submit(i % 2 ? DJ : HOST, code, {
          id: `race-${i}`,
          baseRevision: 0,
          type: 'seek',
          payload: { position: i },
        })
      )
    )

    expect(settled.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    expect(
      settled
        .filter((r) => r.status === 'rejected')
        .every(
          (r) =>
            (r as PromiseRejectedResult).reason.code === 'PARTY_STALE_REVISION'
        )
    ).toBe(true)
  })

  it('streams sequenced commands, with their playback state, to the room', async () => {
    const code = await newRoom()
    const { getInitialEvents } = await rooms.authorizeStream(LISTENER, code)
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
    await next() // members snapshot

    await commands.submit(HOST, code, {
      id: 'e1',
      baseRevision: 0,
      type: 'play',
    })
    await commands.submit(DJ, code, {
      id: 'e2',
      baseRevision: 1,
      type: 'pause',
    })

    const first = await next()
    const second = await next()
    expect(first).toContain('id: 1\nevent: command')
    expect(first).toContain(`"actorId":"${HOST}"`)
    expect(first).toContain('"status":"playing"')
    expect(second).toContain('id: 2\nevent: command')
    expect(second).toContain('"status":"paused"')
    controller.abort()
  })

  it('refuses commands once the room is closed', async () => {
    const code = await newRoom()
    await rooms.close(HOST, code)

    await expect(
      commands.submit(HOST, code, { id: 'z1', baseRevision: 0, type: 'play' })
    ).rejects.toMatchObject({ code: 'PARTY_ROOM_CLOSED' })
  })
})
