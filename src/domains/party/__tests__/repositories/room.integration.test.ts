/**
 * Integration tests for the party room repository.
 *
 * @module domains/party/__tests__/repositories/room.integration
 * @remarks
 * Opt-in: only runs when `RUN_DB_TESTS` is set against a real Postgres with
 * migrations applied. Self-seeding with reserved ids (`party-it-*`) removed in
 * `afterAll`. Proves the SQL a mock cannot: the atomic room + host insert, the
 * code-collision retry, the database-enforced password rule and the listing
 * filter.
 */
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import type { Pool as PgPool } from 'pg'

vi.mock('@party/utils/room-code', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@party/utils/room-code')>()
  return { generateRoomCode: vi.fn(actual.generateRoomCode) }
})

const enabled = !!process.env.RUN_DB_TESTS

const OWNER = 'party-it-owner'
const OTHER = 'party-it-other'

describe.skipIf(!enabled)('party room repository (integration)', () => {
  let pool: PgPool
  let roomRepository: (typeof import('@party/repositories/room'))['roomRepository']
  let generateRoomCode: ReturnType<typeof vi.fn>

  const memberRoles = async (code: string) => {
    const { rows } = await pool.query(
      `SELECT m.user_id, m.role FROM party_member m
         JOIN party_room r ON r.id = m.room_id WHERE r.code = $1`,
      [code]
    )
    return rows as { user_id: string; role: string }[]
  }

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query(
      `INSERT INTO "user" (id, name, email) VALUES
         ($1,'Party Owner','party-it-owner@example.test'),
         ($2,'Party Other','party-it-other@example.test')
       ON CONFLICT (id) DO NOTHING`,
      [OWNER, OTHER]
    )
    ;({ roomRepository } = await import('@party/repositories/room'))
    generateRoomCode = (await import('@party/utils/room-code'))
      .generateRoomCode as unknown as ReturnType<typeof vi.fn>
  })

  // The per-owner active-room cap would otherwise fill up across tests.
  afterEach(async () => {
    await pool.query(
      `UPDATE party_room SET is_active = false WHERE owner_id = ANY($1)`,
      [[OWNER, OTHER]]
    )
  })

  afterAll(async () => {
    await pool.query(`DELETE FROM "user" WHERE id = ANY($1)`, [[OWNER, OTHER]])
    await pool.end()
  })

  it('creates the room and makes the owner its only host', async () => {
    const room = await roomRepository.create({
      ownerId: OWNER,
      name: 'Friday opening night',
      accessType: 'public',
    })

    expect(room).toMatchObject({
      ownerId: OWNER,
      name: 'Friday opening night',
      accessType: 'public',
      isActive: true,
      revision: 0,
    })
    expect(room.code).toHaveLength(8)
    expect(await memberRoles(room.code)).toEqual([
      { user_id: OWNER, role: 'host' },
    ])
  })

  it('never returns the password hash or the internal id publicly', async () => {
    const created = await roomRepository.create({
      ownerId: OWNER,
      name: 'Locked room',
      accessType: 'password',
      passwordHash: 'scrypt:hash',
    })
    const found = await roomRepository.findPublicByCode(created.code)

    expect(found).toBeDefined()
    expect(found).not.toHaveProperty('passwordHash')
    expect(found).not.toHaveProperty('id')
    expect(created).not.toHaveProperty('passwordHash')
  })

  it('returns the hash only through the server-side lookup', async () => {
    const created = await roomRepository.create({
      ownerId: OWNER,
      name: 'Locked room 2',
      accessType: 'password',
      passwordHash: 'scrypt:hash-2',
    })
    const secret = await roomRepository.findWithSecretByCode(created.code)

    expect(secret?.passwordHash).toBe('scrypt:hash-2')
    expect(secret?.id).toEqual(expect.any(Number))
  })

  it('refuses a password room without a hash and a public room with one', async () => {
    await expect(
      roomRepository.create({
        ownerId: OWNER,
        name: 'No hash',
        accessType: 'password',
      })
    ).rejects.toThrow()
    await expect(
      roomRepository.create({
        ownerId: OWNER,
        name: 'Stray hash',
        accessType: 'public',
        passwordHash: 'scrypt:hash',
      })
    ).rejects.toThrow()
  })

  it('retries with a fresh code when the first one is taken', async () => {
    const first = await roomRepository.create({
      ownerId: OWNER,
      name: 'Original',
      accessType: 'invite',
    })
    generateRoomCode.mockReturnValueOnce(first.code)

    const second = await roomRepository.create({
      ownerId: OTHER,
      name: 'Collider',
      accessType: 'invite',
    })

    expect(second.code).not.toBe(first.code)
    expect(await memberRoles(second.code)).toEqual([
      { user_id: OTHER, role: 'host' },
    ])
  })

  it('caps active rooms per owner, even under parallel creates', async () => {
    const create = (name: string) =>
      roomRepository.create({ ownerId: OWNER, name, accessType: 'public' })
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, (_, i) => create(`Parallel ${i}`))
    )

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(3)
    for (const r of results.filter((r) => r.status === 'rejected')) {
      expect(r).toMatchObject({
        reason: { code: 'PARTY_ROOM_LIMIT_EXCEEDED' },
      })
    }
    const { rows } = await pool.query(
      `SELECT count(*)::int AS n FROM party_room WHERE owner_id = $1 AND is_active`,
      [OWNER]
    )
    expect(rows[0].n).toBe(3)
  })

  it('frees a slot when a room closes and ignores other owners', async () => {
    const first = await roomRepository.create({
      ownerId: OWNER,
      name: 'A',
      accessType: 'public',
    })
    for (const name of ['B', 'C']) {
      await roomRepository.create({
        ownerId: OWNER,
        name,
        accessType: 'public',
      })
    }
    await roomRepository.create({
      ownerId: OTHER,
      name: 'Other owner',
      accessType: 'public',
    })
    await pool.query(
      `UPDATE party_room SET is_active = false WHERE code = $1`,
      [first.code]
    )

    await expect(
      roomRepository.create({ ownerId: OWNER, name: 'D', accessType: 'public' })
    ).resolves.toMatchObject({ name: 'D' })
  })

  it('counts hosted rooms: handing a room over frees the owner slot', async () => {
    const rooms = []
    for (const name of ['H1', 'H2', 'H3']) {
      rooms.push(
        await roomRepository.create({
          ownerId: OWNER,
          name,
          accessType: 'public',
        })
      )
    }
    const { rows } = await pool.query(
      `SELECT id FROM party_room WHERE code = $1`,
      [rooms[0]?.code]
    )
    const roomId = rows[0].id as number
    await pool.query(
      `INSERT INTO party_member (room_id, user_id, role) VALUES ($1, $2, 'listener')`,
      [roomId, OTHER]
    )
    const { memberRepository } = await import('@party/repositories/member')
    await memberRepository.leave(roomId, OWNER)

    await expect(
      roomRepository.create({
        ownerId: OWNER,
        name: 'H4',
        accessType: 'public',
      })
    ).resolves.toMatchObject({ name: 'H4' })
  })

  it('returns undefined for an unknown code', async () => {
    expect(await roomRepository.findPublicByCode('NOPE2345')).toBeUndefined()
    expect(
      await roomRepository.findWithSecretByCode('NOPE2345')
    ).toBeUndefined()
  })

  it('lists only active public rooms', async () => {
    const open = await roomRepository.create({
      ownerId: OWNER,
      name: 'Listed',
      accessType: 'public',
    })
    const hidden = await roomRepository.create({
      ownerId: OWNER,
      name: 'Hidden invite',
      accessType: 'invite',
    })
    const closed = await roomRepository.create({
      ownerId: OWNER,
      name: 'Closed public',
      accessType: 'public',
    })
    await pool.query(
      `UPDATE party_room SET is_active = false WHERE code = $1`,
      [closed.code]
    )

    const codes = (await roomRepository.listPublicActive(50)).map(
      (room) => room.code
    )

    expect(codes).toContain(open.code)
    expect(codes).not.toContain(hidden.code)
    expect(codes).not.toContain(closed.code)
  })

  it('honours the listing limit and returns newest first', async () => {
    const rooms = await roomRepository.listPublicActive(2)

    expect(rooms.length).toBeLessThanOrEqual(2)
    const times = rooms.map((room) => room.createdAt.getTime())
    expect(times).toEqual([...times].sort((a, b) => b - a))
  })
})
