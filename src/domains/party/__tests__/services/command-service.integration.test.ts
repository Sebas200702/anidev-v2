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
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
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
  let members: typeof import('@party/services/member')['partyMemberService']
  let queueStore: typeof import('@party/cache/queue-state')['queueStateStore']

  const newRoom = async () => {
    const { code } = await rooms.create(HOST, {
      name: 'cmd',
      accessType: 'public',
    })
    await rooms.join(DJ, code)
    await rooms.join(LISTENER, code)
    await members.update(HOST, code, DJ, { role: 'dj' })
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
    ;({ partyMemberService: members } = await import('@party/services/member'))
    events = await import('@party/events')
    ;({ playbackStateStore: store } = await import(
      '@party/cache/playback-state'
    ))
    ;({ queueStateStore: queueStore } = await import(
      '@party/cache/queue-state'
    ))
  })

  // Rooms are capped per owner: free the slots between tests.
  afterEach(async () => {
    await pool.query(
      `UPDATE party_room SET is_active = false WHERE owner_id = $1`,
      [HOST]
    )
  })

  afterAll(async () => {
    await pool.query(`DELETE FROM "user" WHERE id = ANY($1)`, [
      [HOST, DJ, LISTENER],
    ])
    await pool.end()
    const { redis } = await import('@lib/cache')
    redis.disconnect()
  })

  const song = (uid: string) => ({
    uid,
    kind: 'music' as const,
    resourceId: `music:${uid}`,
    title: uid,
    payload: {},
  })

  it('sequences commands, stores the server-computed state and enforces roles', async () => {
    const code = await newRoom()

    const add = await commands.submit(DJ, code, {
      id: 'a0',
      baseRevision: 0,
      type: 'enqueue',
      payload: { items: [song('item-1'), song('item-2')] },
    })
    const play = await commands.submit(HOST, code, {
      id: 'a1',
      baseRevision: 1,
      type: 'setCurrent',
      payload: { uid: 'item-1' },
    })
    const seek = await commands.submit(DJ, code, {
      id: 'a2',
      baseRevision: 2,
      type: 'seek',
      payload: { position: 90 },
    })

    expect([add.revision, play.revision, seek.revision]).toEqual([1, 2, 3])
    expect(await store.get(code)).toMatchObject({
      uid: 'item-1',
      status: 'loading',
      positionAt: { position: 90 },
    })
    await expect(
      commands.submit(LISTENER, code, {
        id: 'a3',
        baseRevision: 3,
        type: 'play',
      })
    ).rejects.toMatchObject({ code: 'AUTH_FORBIDDEN' })
    await expect(
      commands.submit(LISTENER, code, {
        id: 'a3b',
        baseRevision: 3,
        type: 'clear',
      })
    ).rejects.toMatchObject({ code: 'AUTH_FORBIDDEN' })
    await expect(
      commands.submit(DJ, code, { id: 'a4', baseRevision: 3, type: 'clear' })
    ).resolves.toMatchObject({ revision: 4 })
    // Clearing keeps what is playing.
    expect((await queueStore.get(code)).order).toEqual(['item-1'])
    expect(await store.get(code)).toMatchObject({ uid: 'item-1' })
    // A listener adds by default, and takes back only their own.
    await commands.submit(LISTENER, code, {
      id: 'a5',
      baseRevision: 4,
      type: 'enqueue',
      payload: { items: [song('mine')] },
    })
    await expect(
      commands.submit(LISTENER, code, {
        id: 'a6',
        baseRevision: 5,
        type: 'remove',
        payload: { uid: 'mine' },
      })
    ).resolves.toMatchObject({ revision: 6 })
  })

  it('keeps the queue, order and current item in step across commands', async () => {
    const code = await newRoom()
    const send = (id: string, baseRevision: number, command: object) =>
      commands.submit(DJ, code, { id, baseRevision, ...command } as never)

    await send('q1', 0, {
      type: 'enqueue',
      payload: { items: [song('a'), song('b'), song('c')] },
    })
    await send('q2', 1, { type: 'next' })
    await send('q3', 2, { type: 'move', payload: { uid: 'c', toIndex: 0 } })
    await send('q4', 3, { type: 'remove', payload: { uid: 'a' } })

    expect((await queueStore.get(code)).order).toEqual(['c', 'b'])
    expect(await store.get(code)).toMatchObject({ uid: 'b' })
    await expect(
      send('q5', 4, { type: 'remove', payload: { uid: 'ghost' } })
    ).rejects.toMatchObject({ code: 'PARTY_QUEUE_INVALID' })
    // The invalid command consumed no revision.
    await expect(send('q6', 4, { type: 'next' })).resolves.toMatchObject({
      revision: 5,
    })
  })

  it('serializes concurrent commands: queue and revisions never lose an update', async () => {
    const code = await newRoom()
    const results = await Promise.allSettled(
      Array.from({ length: 6 }, (_, i) =>
        commands.submit(DJ, code, {
          id: `c${i}`,
          baseRevision: 0,
          type: 'enqueue',
          payload: { items: [song(`s${i}`)] },
        })
      )
    )

    const won = results.filter((r) => r.status === 'fulfilled')
    expect(won).toHaveLength(1)
    expect((await queueStore.get(code)).order).toHaveLength(1)
    const { rows } = await pool.query(
      'SELECT revision FROM party_room WHERE code = $1',
      [code]
    )
    expect(rows[0].revision).toBe(1)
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
    await next() // room snapshot
    await next() // members snapshot
    await next() // chat snapshot
    await next() // queue snapshot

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
