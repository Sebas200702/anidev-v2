/**
 * Integration tests for the party member repository.
 *
 * @module domains/party/__tests__/repositories/member.integration
 * @remarks
 * Opt-in: only runs when `RUN_DB_TESTS` is set against a real Postgres with
 * migrations applied. Self-seeding with reserved ids (`party-mit-*`) removed in
 * `afterAll`. Proves what a mock cannot: idempotent join, the host hand-over
 * when the host leaves, and closing an emptied room.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

const HOST = 'party-mit-host'
const A = 'party-mit-a'
const B = 'party-mit-b'

describe.skipIf(!enabled)('party member repository (integration)', () => {
  let pool: PgPool
  let roomRepository: (typeof import('@party/repositories/room'))['roomRepository']
  let memberRepository: (typeof import('@party/repositories/member'))['memberRepository']

  const newRoom = async () => {
    const room = await roomRepository.create({
      ownerId: HOST,
      name: 'member room',
      accessType: 'public',
    })
    const found = await roomRepository.findWithSecretByCode(room.code)
    return { code: room.code, id: found?.id as number }
  }

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query(
      `INSERT INTO "user" (id, name, email) VALUES
         ($1,'Host','party-mit-host@example.test'),
         ($2,'A','party-mit-a@example.test'),
         ($3,'B','party-mit-b@example.test')
       ON CONFLICT (id) DO NOTHING`,
      [HOST, A, B]
    )
    ;({ roomRepository } = await import('@party/repositories/room'))
    ;({ memberRepository } = await import('@party/repositories/member'))
  })

  // Rooms are capped per owner: free the slots between tests.
  afterEach(async () => {
    await pool.query(
      `UPDATE party_room SET is_active = false WHERE owner_id = $1`,
      [HOST]
    )
  })

  afterAll(async () => {
    await pool.query(`DELETE FROM "user" WHERE id = ANY($1)`, [[HOST, A, B]])
    await pool.end()
  })

  it('joins as listener and is idempotent for an existing member', async () => {
    const { id } = await newRoom()

    expect(await memberRepository.join(id, A)).toEqual({
      role: 'listener',
      isNew: true,
    })
    await memberRepository.setRole(id, A, 'dj')

    expect(await memberRepository.join(id, A)).toEqual({
      role: 'dj',
      isNew: false,
    })
    expect(await memberRepository.join(id, HOST)).toEqual({
      role: 'host',
      isNew: false,
    })
  })

  it('finds a role and returns undefined for a non-member', async () => {
    const { id } = await newRoom()

    expect(await memberRepository.findRole(id, HOST)).toBe('host')
    expect(await memberRepository.findRole(id, B)).toBeUndefined()
  })

  it('lists members oldest first with their role', async () => {
    const { id } = await newRoom()
    await memberRepository.join(id, A)
    await sleep(5)
    await memberRepository.join(id, B)

    const members = await memberRepository.list(id)

    expect(members.map((m) => [m.userId, m.role])).toEqual([
      [HOST, 'host'],
      [A, 'listener'],
      [B, 'listener'],
    ])
  })

  it('changes a role only for an existing non-host member', async () => {
    const { id } = await newRoom()
    await memberRepository.join(id, A)

    expect(await memberRepository.setRole(id, A, 'dj')).toBe(true)
    expect(await memberRepository.setRole(id, B, 'dj')).toBe(false)
    expect(await memberRepository.setRole(id, HOST, 'listener')).toBe(false)
    expect(await memberRepository.findRole(id, HOST)).toBe('host')
  })

  it('refreshes lastSeenAt and the room activity on touch', async () => {
    const { id } = await newRoom()
    const read = async () =>
      (
        await pool.query(
          `SELECT m.last_seen_at AS seen, r.last_activity_at AS activity
             FROM party_member m JOIN party_room r ON r.id = m.room_id
            WHERE m.room_id = $1 AND m.user_id = $2`,
          [id, HOST]
        )
      ).rows[0]
    const before = await read()
    await sleep(15)

    expect(await memberRepository.touch(id, HOST)).toBe(true)

    const after = await read()
    expect(after.seen > before.seen).toBe(true)
    expect(after.activity > before.activity).toBe(true)
    expect(await memberRepository.touch(id, B)).toBe(false)
  })

  it('a listener leaving changes nothing else', async () => {
    const { id } = await newRoom()
    await memberRepository.join(id, A)

    expect(await memberRepository.leave(id, A)).toEqual({
      wasMember: true,
      newHostId: undefined,
      isClosed: false,
    })
    expect(await memberRepository.findRole(id, A)).toBeUndefined()
    expect(await memberRepository.findRole(id, HOST)).toBe('host')
  })

  it('leaving when not a member is a no-op', async () => {
    const { id } = await newRoom()

    expect(await memberRepository.leave(id, B)).toEqual({
      wasMember: false,
      newHostId: undefined,
      isClosed: false,
    })
  })

  it('hands the host role to the oldest remaining member', async () => {
    const { id } = await newRoom()
    await memberRepository.join(id, A)
    await sleep(5)
    await memberRepository.join(id, B)

    const result = await memberRepository.leave(id, HOST)

    expect(result).toEqual({ wasMember: true, newHostId: A, isClosed: false })
    expect(await memberRepository.findRole(id, A)).toBe('host')
    expect(await memberRepository.findRole(id, B)).toBe('listener')
  })

  it('closes the room when the last member leaves', async () => {
    const { id, code } = await newRoom()

    const result = await memberRepository.leave(id, HOST)

    expect(result).toEqual({
      wasMember: true,
      newHostId: undefined,
      isClosed: true,
    })
    expect((await roomRepository.findPublicByCode(code))?.isActive).toBe(false)
  })

  it('closes a room explicitly and only once', async () => {
    const { id, code } = await newRoom()

    expect(await memberRepository.closeRoom(id)).toBe(true)
    expect(await memberRepository.closeRoom(id)).toBe(false)
    expect((await roomRepository.findPublicByCode(code))?.isActive).toBe(false)
  })
})
