/**
 * End-to-end test of the room service against real Postgres and Dragonfly.
 *
 * @module domains/party/__tests__/services/room-service.integration
 * @remarks
 * Opt-in: only runs when `RUN_DB_TESTS` is set. Self-seeding with reserved ids
 * (`party-svc-*`) removed in `afterAll`. Proves the real scrypt password check,
 * the host hand-over and that membership events reach an SSE subscriber.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

const HOST = 'party-svc-host'
const A = 'party-svc-a'
const B = 'party-svc-b'

describe.skipIf(!enabled)('party room service (integration)', () => {
  let pool: PgPool
  let service: (typeof import('@party/services/room'))['partyRoomService']
  let people: (typeof import('@party/services/member'))['partyMemberService']
  let events: typeof import('@party/events')

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query(
      `INSERT INTO "user" (id, name, email) VALUES
         ($1,'Host','party-svc-host@example.test'),
         ($2,'A','party-svc-a@example.test'),
         ($3,'B','party-svc-b@example.test')
       ON CONFLICT (id) DO NOTHING`,
      [HOST, A, B]
    )
    ;({ partyRoomService: service } = await import('@party/services/room'))
    ;({ partyMemberService: people } = await import('@party/services/member'))
    events = await import('@party/events')
  })

  afterAll(async () => {
    await pool.query(`DELETE FROM "user" WHERE id = ANY($1)`, [[HOST, A, B]])
    await pool.end()
    const { redis } = await import('@lib/cache')
    redis.disconnect()
  })

  it('protects a password room with a real scrypt check', async () => {
    const room = await service.create(HOST, {
      name: 'Locked',
      accessType: 'password',
      password: 'correct horse battery',
    })

    await expect(service.join(A, room.code)).rejects.toMatchObject({
      code: 'AUTH_FORBIDDEN',
    })
    await expect(
      service.join(A, room.code, 'wrong password!')
    ).rejects.toMatchObject({ code: 'AUTH_FORBIDDEN' })
    const joined = await service.join(A, room.code, 'correct horse battery')

    expect(joined.role).toBe('listener')
    expect(joined.room).not.toHaveProperty('passwordHash')
    const stored = await pool.query(
      'SELECT password_hash FROM party_room WHERE code = $1',
      [room.code]
    )
    expect(stored.rows[0].password_hash).not.toContain('correct horse')
    // A member re-enters without the password and keeps their role.
    expect((await service.join(A, room.code)).role).toBe('listener')
  })

  it('runs the room lifecycle: roles, host hand-over, close', async () => {
    const room = await service.create(HOST, {
      name: 'Lifecycle',
      accessType: 'invite',
    })
    await service.join(A, room.code)
    await service.join(B, room.code)

    await expect(
      people.update(A, room.code, B, { role: 'dj' })
    ).rejects.toMatchObject({
      code: 'AUTH_FORBIDDEN',
    })
    await people.update(HOST, room.code, A, { role: 'dj' })
    await service.heartbeat(B, room.code)

    await service.leave(HOST, room.code)
    const members = await people.list(A, room.code)
    expect(members.find((m) => m.role === 'host')?.userId).toBe(A)

    await service.close(A, room.code)
    await expect(service.join(B, room.code)).rejects.toMatchObject({
      code: 'PARTY_ROOM_CLOSED',
    })
    await expect(service.get('ZZZZZZZZ', A)).rejects.toMatchObject({
      code: 'PARTY_ROOM_NOT_FOUND',
    })
  })

  it('hands the room over and keeps a removed person out', async () => {
    const { code } = await service.create(HOST, {
      name: 'Hand-over',
      accessType: 'public',
    })
    await service.join(A, code)
    await service.join(B, code)
    await people.update(HOST, code, A, { overrides: { skip: 'allow' } })

    await people.makeHost(HOST, code, A)
    const after = await people.list(A, code)
    expect(after.map(({ userId, role }) => [userId, role])).toEqual([
      [HOST, 'dj'],
      [A, 'host'],
      [B, 'listener'],
    ])
    expect(after[1]).toMatchObject({ name: 'A', overrides: {} })

    await people.remove(A, code, B)
    await expect(service.join(B, code)).rejects.toMatchObject({
      code: 'AUTH_FORBIDDEN',
    })
    expect(await service.get(code, B)).toMatchObject({
      memberCount: 2,
      people: [{ name: 'A' }, { name: 'Host' }],
      viewer: { role: null, isRemoved: true },
    })
  })

  it('streams a snapshot then the members events of the room', async () => {
    const room = await service.create(HOST, {
      name: 'Streamed',
      accessType: 'public',
    })
    const { getInitialEvents } = await service.authorizeStream(HOST, room.code)
    const controller = new AbortController()
    const response = await events.createPartyEventStream({
      code: room.code,
      signal: controller.signal,
      getInitialEvents,
    })
    const reader =
      response.body?.getReader() as ReadableStreamDefaultReader<Uint8Array>
    const decoder = new TextDecoder()
    const next = async () => decoder.decode((await reader.read()).value)

    expect(await next()).toBe('retry: 3000\n\n')
    expect(await next()).toContain('event: room')
    expect(await next()).toContain('"action":"snapshot"')
    expect(await next()).toContain('event: chat')
    expect(await next()).toContain('event: queue')

    await service.join(B, room.code)
    expect(await next()).toContain('"action":"joined"')

    await service.close(HOST, room.code)
    expect(await next()).toContain('event: closed')
    expect((await reader.read()).done).toBe(true)
    controller.abort()

    await expect(service.authorizeStream(A, room.code)).rejects.toMatchObject({
      code: 'PARTY_ROOM_CLOSED',
    })
  })
})
