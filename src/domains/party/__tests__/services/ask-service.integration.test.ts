/**
 * Asking and answering against real Postgres and Dragonfly.
 *
 * @module domains/party/__tests__/services/ask-service.integration
 * @remarks
 * Opt-in: only runs when `RUN_DB_TESTS` is set. Self-seeding with reserved ids
 * (`party-ask-*`) removed in `afterAll`.
 */
import type { PartyCommand } from '@party/schemas'
import type { Pool as PgPool } from 'pg'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS
const HOST = 'party-ask-host'
const DJ = 'party-ask-dj'
const NOA = 'party-ask-noa'

describe.skipIf(!enabled)('party asks (integration)', () => {
  let pool: PgPool
  let rooms: typeof import('@party/services/room')['partyRoomService']
  let people: typeof import('@party/services/member')['partyMemberService']
  let asks: typeof import('@party/services/ask')['partyAskService']
  let commands: typeof import('@party/services/command')['partyCommandService']
  let queue: typeof import('@party/cache/queue-state')['queueStateStore']
  let playback: typeof import('@party/cache/playback-state')['playbackStateStore']
  let code: string
  let count = 0

  const command = (type: string, payload?: unknown) =>
    ({
      id: `c${++count}`,
      baseRevision: 0,
      type,
      ...(payload !== undefined && { payload }),
    }) as unknown as PartyCommand
  const song = (uid: string) => ({
    uid,
    kind: 'music' as const,
    resourceId: `music:${uid}`,
    title: uid,
    payload: {},
  })
  const byHost = async (cmd: PartyCommand) => {
    const { revision } = await rooms.get(code, HOST)
    return commands.submit(HOST, code, { ...cmd, baseRevision: revision })
  }
  const current = async () => (await playback.get(code))?.uid
  const refused = (promise: Promise<unknown>, errorCode: string) =>
    expect(promise).rejects.toMatchObject({ code: errorCode })

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query(
      `INSERT INTO "user" (id, name, email) VALUES
         ($1,'Ari','party-ask-host@example.test'),
         ($2,'Mika','party-ask-dj@example.test'),
         ($3,'Noa','party-ask-noa@example.test')
       ON CONFLICT (id) DO NOTHING`,
      [HOST, DJ, NOA]
    )
    ;({ partyRoomService: rooms } = await import('@party/services/room'))
    ;({ partyMemberService: people } = await import('@party/services/member'))
    ;({ partyAskService: asks } = await import('@party/services/ask'))
    ;({ partyCommandService: commands } = await import(
      '@party/services/command'
    ))
    ;({ queueStateStore: queue } = await import('@party/cache/queue-state'))
    ;({ playbackStateStore: playback } = await import(
      '@party/cache/playback-state'
    ))
  })

  beforeEach(async () => {
    await pool.query(
      `UPDATE party_room SET is_active = false WHERE owner_id = $1`,
      [HOST]
    )
    ;({ code } = await rooms.create(HOST, { name: 'A', accessType: 'public' }))
    await rooms.join(DJ, code)
    await rooms.join(NOA, code)
    await people.update(HOST, code, DJ, { role: 'dj' })
    await byHost(command('enqueue', { items: [song('a'), song('b')] }))
  })

  afterAll(async () => {
    await pool.query(`DELETE FROM "user" WHERE id = ANY($1)`, [[HOST, DJ, NOA]])
    await pool.end()
    const { redis } = await import('@lib/cache')
    redis.disconnect()
  })

  it('does it on a yes, once, for whoever may do it', async () => {
    const { id } = await asks.ask(NOA, code, command('next'))
    expect(await current()).toBe('a')
    await refused(asks.answer(NOA, code, id, true), 'AUTH_FORBIDDEN')

    const both = await Promise.allSettled([
      asks.answer(HOST, code, id, true),
      asks.answer(DJ, code, id, true),
    ])
    expect(both.map(({ status }) => status).sort()).toEqual([
      'fulfilled',
      'rejected',
    ])
    expect(await current()).toBe('b')
  })

  it('does nothing on a no', async () => {
    const { id } = await asks.ask(NOA, code, command('next'))
    await asks.answer(DJ, code, id, false)
    expect(await current()).toBe('a')
    await refused(asks.answer(DJ, code, id, true), 'PARTY_ASK_GONE')
  })

  it('does not skip another item when the room already moved on', async () => {
    const { id } = await asks.ask(NOA, code, command('next'))
    await byHost(command('next'))
    await refused(asks.answer(HOST, code, id, true), 'PARTY_ASK_GONE')
    expect(await current()).toBe('b')
  })

  it('queues what was asked for under the name of who asked', async () => {
    await people.update(HOST, code, NOA, { overrides: { add: 'ask' } })
    const add = command('enqueue', { items: [song('c')] })
    await refused(commands.submit(NOA, code, add), 'AUTH_FORBIDDEN')

    const { id } = await asks.ask(NOA, code, add)
    await asks.answer(HOST, code, id, true)
    expect((await queue.get(code)).items.c).toMatchObject({
      addedBy: NOA,
      adder: { name: 'Noa' },
    })
  })

  it('refuses to ask for what is blocked, and a yes after blocking it', async () => {
    await refused(
      asks.ask(NOA, code, command('rate', { rate: 2 })),
      'AUTH_FORBIDDEN'
    )
    const { id } = await asks.ask(NOA, code, command('pause'))
    await people.update(HOST, code, NOA, { overrides: { play: 'block' } })
    await refused(asks.answer(HOST, code, id, true), 'AUTH_FORBIDDEN')
    expect((await playback.get(code))?.status).toBe('playing')
  })
})
