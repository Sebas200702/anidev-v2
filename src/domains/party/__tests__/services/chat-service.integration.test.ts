/**
 * The chat against real Postgres and Dragonfly.
 *
 * @module domains/party/__tests__/services/chat-service.integration
 * @remarks
 * Opt-in: only runs when `RUN_DB_TESTS` is set. Self-seeding with reserved ids
 * (`party-chat-*`) removed in `afterAll`.
 */
import type { Pool as PgPool } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS
const HOST = 'party-chat-host'
const NOA = 'party-chat-noa'

describe.skipIf(!enabled)('party chat (integration)', () => {
  let pool: PgPool
  let rooms: (typeof import('@party/services/room'))['partyRoomService']
  let people: (typeof import('@party/services/member'))['partyMemberService']
  let chat: (typeof import('@party/services/chat'))['partyChatService']
  let log: (typeof import('@party/cache/chat-log'))['chatLogStore']

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query(
      `INSERT INTO "user" (id, name, email) VALUES
         ($1,'Ari','party-chat-host@example.test'),
         ($2,'Noa','party-chat-noa@example.test')
       ON CONFLICT (id) DO NOTHING`,
      [HOST, NOA]
    )
    ;({ partyRoomService: rooms } = await import('@party/services/room'))
    ;({ partyMemberService: people } = await import('@party/services/member'))
    ;({ partyChatService: chat } = await import('@party/services/chat'))
    ;({ chatLogStore: log } = await import('@party/cache/chat-log'))
  })

  afterAll(async () => {
    await pool.query(`DELETE FROM "user" WHERE id = ANY($1)`, [[HOST, NOA]])
    await pool.end()
    const { redis } = await import('@lib/cache')
    redis.disconnect()
  })

  const refused = (promise: Promise<unknown>, code = 'AUTH_FORBIDDEN') =>
    expect(promise).rejects.toMatchObject({ code })

  it('follows the mode, keeps who was picked, and goes away with the room', async () => {
    const { code } = await rooms.create(HOST, {
      name: 'Chat',
      accessType: 'public',
      chatMode: 'picked',
    })
    await rooms.join(NOA, code)
    await refused(chat.send(NOA, code, 'psst'))
    await chat.send(HOST, code, 'welcome')

    await people.update(HOST, code, NOA, { canChat: true })
    await chat.send(NOA, code, 'thanks')
    // A new role does not take the word back.
    await people.update(HOST, code, NOA, { role: 'dj' })
    await chat.send(NOA, code, 'still here')

    await rooms.updateRules(HOST, code, { chatMode: 'off' })
    await refused(chat.send(HOST, code, 'hello?'))
    expect((await log.list(code)).map(({ text }) => text)).toEqual([
      'welcome',
      'thanks',
      'still here',
    ])

    await rooms.close(HOST, code)
    expect(await log.list(code)).toEqual([])
  })

  it('keeps the last hundred messages and stops a flood', async () => {
    const message = (n: number) => ({
      id: `m${n}`,
      userId: NOA,
      name: 'Noa',
      avatar: null,
      text: String(n),
      sentAt: n,
    })
    for (let n = 0; n < 105; n++) await log.append('CHATFULL', message(n))
    const kept = await log.list('CHATFULL')
    expect(kept).toHaveLength(100)
    expect(kept[0]?.text).toBe('5')
    await log.clear('CHATFULL')

    const { code } = await rooms.create(HOST, {
      name: 'Flood',
      accessType: 'public',
    })
    for (let n = 0; n < 5; n++) await chat.send(HOST, code, 'spam')
    await refused(chat.send(HOST, code, 'spam'), 'RATE_LIMITED')
    await rooms.close(HOST, code)
  })
})
