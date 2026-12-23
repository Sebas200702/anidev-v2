/**
 * Route tests for `/api/party-rooms/*`: validation, session guard, status codes
 * and the envelope. The service is mocked; its rules have their own tests.
 *
 * @module pages/api/party-rooms/__tests__/party-rooms-routes
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { partyStaleRevision } from '@party/errors'
import { authForbidden } from '@shared/errors/auth-errors'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const m = vi.hoisted(() => ({
  create: vi.fn(),
  list: vi.fn(),
  get: vi.fn(),
  join: vi.fn(),
  leave: vi.fn(),
  heartbeat: vi.fn(),
  updateRules: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  makeHost: vi.fn(),
  ask: vi.fn(),
  answer: vi.fn(),
  say: vi.fn(),
  close: vi.fn(),
  listMembers: vi.fn(),
  authorizeStream: vi.fn(),
  stream: vi.fn(),
  submit: vi.fn(),
}))
vi.mock('@party/services/room', () => ({ partyRoomService: m }))
vi.mock('@party/services/member', () => ({
  partyMemberService: {
    list: m.listMembers,
    update: m.update,
    remove: m.remove,
    makeHost: m.makeHost,
  },
}))
vi.mock('@party/services/ask', () => ({
  partyAskService: { ask: m.ask, answer: m.answer },
}))
vi.mock('@party/services/chat', () => ({ partyChatService: { send: m.say } }))
vi.mock('@party/services/command', () => ({
  partyCommandService: { submit: m.submit },
}))
vi.mock('@party/events', () => ({ createPartyEventStream: m.stream }))

const routes = {
  index: await import('@/pages/api/party-rooms/index'),
  time: await import('@/pages/api/party-rooms/time'),
  room: await import('@/pages/api/party-rooms/[code]/index'),
  join: await import('@/pages/api/party-rooms/[code]/join'),
  leave: await import('@/pages/api/party-rooms/[code]/leave'),
  heartbeat: await import('@/pages/api/party-rooms/[code]/heartbeat'),
  close: await import('@/pages/api/party-rooms/[code]/close'),
  members: await import('@/pages/api/party-rooms/[code]/members/index'),
  member: await import('@/pages/api/party-rooms/[code]/members/[userId]'),
  host: await import('@/pages/api/party-rooms/[code]/host'),
  asks: await import('@/pages/api/party-rooms/[code]/asks/index'),
  answer: await import('@/pages/api/party-rooms/[code]/asks/[askId]'),
  chat: await import('@/pages/api/party-rooms/[code]/chat'),
  events: await import('@/pages/api/party-rooms/[code]/events'),
  commands: await import('@/pages/api/party-rooms/[code]/commands'),
}

type RouteFn = (ctx: unknown) => Promise<Response>
const CODE = 'ABCD2345'

const call = (
  route: unknown,
  {
    method = 'GET',
    params = {},
    query = '',
    body,
    locals = { user: { id: 'u1' } },
  }: {
    method?: string
    params?: Record<string, string>
    query?: string
    body?: unknown
    locals?: Record<string, unknown>
  } = {}
) =>
  (route as RouteFn)({
    request: new Request(`http://localhost:4321/api/party-rooms${query}`, {
      method,
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    params,
    locals,
  })

beforeEach(() => vi.clearAllMocks())

describe('session guard', () => {
  it.each([
    ['list', routes.index.GET, {}],
    ['create', routes.index.POST, { method: 'POST', body: { name: 'x' } }],
    ['get', routes.room.GET, { params: { code: CODE } }],
    ['join', routes.join.POST, { params: { code: CODE } }],
    ['leave', routes.leave.POST, { params: { code: CODE } }],
    ['heartbeat', routes.heartbeat.POST, { params: { code: CODE } }],
    ['close', routes.close.POST, { params: { code: CODE } }],
    ['members', routes.members.GET, { params: { code: CODE } }],
    [
      'role',
      routes.member.PATCH,
      {
        method: 'PATCH',
        params: { code: CODE, userId: 'x' },
        body: { role: 'dj' },
      },
    ],
    [
      'permissions',
      routes.room.PATCH,
      {
        method: 'PATCH',
        params: { code: CODE },
        body: { rolePermissions: { listener: { add: 'ask' } } },
      },
    ],
    [
      'remove',
      routes.member.DELETE,
      { method: 'DELETE', params: { code: CODE, userId: 'x' } },
    ],
    [
      'host',
      routes.host.POST,
      { method: 'POST', params: { code: CODE }, body: { userId: 'x' } },
    ],
    [
      'ask',
      routes.asks.POST,
      {
        method: 'POST',
        params: { code: CODE },
        body: { id: 'c', baseRevision: 0, type: 'next' },
      },
    ],
    [
      'chat',
      routes.chat.POST,
      { method: 'POST', params: { code: CODE }, body: { text: 'hi' } },
    ],
    ['events', routes.events.GET, { params: { code: CODE } }],
    ['time', routes.time.GET, {}],
    [
      'commands',
      routes.commands.POST,
      {
        method: 'POST',
        params: { code: CODE },
        body: { id: 'c1', baseRevision: 0, type: 'pause' },
      },
    ],
  ])('%s answers 401 without a session', async (_name, route, options) => {
    const res = await call(route, { ...options, locals: {} })
    expect(res.status).toBe(401)
  })
})

describe('POST /api/party-rooms', () => {
  it('creates a room: 201 with the public room', async () => {
    m.create.mockResolvedValue({ code: CODE, name: 'Night' })

    const res = await call(routes.index.POST, {
      method: 'POST',
      body: { name: 'Night' },
    })

    expect(res.status).toBe(201)
    expect(m.create).toHaveBeenCalledWith('u1', {
      name: 'Night',
      accessType: 'public',
    })
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect((await res.json()).data).toEqual({ code: CODE, name: 'Night' })
  })

  it('rejects a password room without a password: 400', async () => {
    const res = await call(routes.index.POST, {
      method: 'POST',
      body: { name: 'x', accessType: 'password' },
    })
    expect(res.status).toBe(400)
    expect(m.create).not.toHaveBeenCalled()
  })
})

describe('GET /api/party-rooms', () => {
  it('lists with the default limit and reports the count', async () => {
    m.list.mockResolvedValue([{ code: CODE }])

    const res = await call(routes.index.GET)

    expect(m.list).toHaveBeenCalledWith(20)
    expect((await res.json()).meta.count).toBe(1)
  })

  it('400s a limit above the cap', async () => {
    const res = await call(routes.index.GET, { query: '?limit=500' })
    expect(res.status).toBe(400)
  })
})

describe('GET /api/party-rooms/time', () => {
  it('returns the server clock in epoch milliseconds, uncached', async () => {
    const before = Date.now()
    const res = await call(routes.time.GET)
    const { data } = await res.json()

    expect(data.serverTime).toBeGreaterThanOrEqual(before)
    expect(data.serverTime).toBeLessThanOrEqual(Date.now())
    expect(res.headers.get('Cache-Control')).toBe('no-store')
  })
})

describe('room routes', () => {
  it('GET room normalizes the code', async () => {
    m.get.mockResolvedValue({ code: CODE })
    const res = await call(routes.room.GET, { params: { code: 'abcd2345' } })
    expect(res.status).toBe(200)
    expect(m.get).toHaveBeenCalledWith(CODE, 'u1')
  })

  it('400s a malformed code', async () => {
    const res = await call(routes.room.GET, { params: { code: 'nope' } })
    expect(res.status).toBe(400)
  })

  it('join forwards the password and returns room + role', async () => {
    m.join.mockResolvedValue({ room: { code: CODE }, role: 'listener' })

    const res = await call(routes.join.POST, {
      method: 'POST',
      params: { code: CODE },
      body: { password: 'secret-pass' },
    })

    expect(res.status).toBe(200)
    expect(m.join).toHaveBeenCalledWith('u1', CODE, 'secret-pass')
    expect((await res.json()).data.role).toBe('listener')
  })

  it('join answers 403 for a wrong password', async () => {
    m.join.mockRejectedValue(authForbidden())
    const res = await call(routes.join.POST, {
      method: 'POST',
      params: { code: CODE },
    })
    expect(res.status).toBe(403)
  })

  it.each([
    ['leave', routes.leave.POST, 'leave'],
    ['heartbeat', routes.heartbeat.POST, 'heartbeat'],
    ['close', routes.close.POST, 'close'],
  ])('%s answers 204 with no body', async (_name, route, method) => {
    const res = await call(route, { method: 'POST', params: { code: CODE } })

    expect(res.status).toBe(204)
    expect(await res.text()).toBe('')
    expect(m[method as 'leave']).toHaveBeenCalledWith('u1', CODE)
  })

  it('members lists for the caller', async () => {
    m.listMembers.mockResolvedValue([{ userId: 'u1', role: 'host' }])
    const res = await call(routes.members.GET, { params: { code: CODE } })
    expect(m.listMembers).toHaveBeenCalledWith('u1', CODE)
    expect((await res.json()).meta.count).toBe(1)
  })

  it('role change answers 204 and 400s the host role', async () => {
    const ok = await call(routes.member.PATCH, {
      method: 'PATCH',
      params: { code: CODE, userId: 'target' },
      body: { role: 'dj' },
    })
    expect(ok.status).toBe(204)
    expect(m.update).toHaveBeenCalledWith('u1', CODE, 'target', {
      role: 'dj',
    })

    const bad = await call(routes.member.PATCH, {
      method: 'PATCH',
      params: { code: CODE, userId: 'target' },
      body: { role: 'host' },
    })
    expect(bad.status).toBe(400)
  })

  it('changes one person’s permissions and what the roles may do', async () => {
    const person = await call(routes.member.PATCH, {
      method: 'PATCH',
      params: { code: CODE, userId: 'target' },
      body: { overrides: { skip: 'allow' } },
    })
    expect(person.status).toBe(204)
    expect(m.update).toHaveBeenCalledWith('u1', CODE, 'target', {
      overrides: { skip: 'allow' },
    })

    m.updateRules.mockResolvedValue({ rolePermissions: {} })
    const room = await call(routes.room.PATCH, {
      method: 'PATCH',
      params: { code: CODE },
      body: { rolePermissions: { listener: { add: 'ask' } } },
    })
    expect(room.status).toBe(200)
    expect(m.updateRules).toHaveBeenCalledWith('u1', CODE, {
      rolePermissions: { listener: { add: 'ask' } },
    })
  })

  it('removes a person, hands the room over and takes an ask', async () => {
    const params = { code: CODE, userId: 'target' }
    const removed = await call(routes.member.DELETE, {
      method: 'DELETE',
      params,
    })
    const host = await call(routes.host.POST, {
      method: 'POST',
      params: { code: CODE },
      body: { userId: 'target' },
    })
    const askId = 'b3d1f7a2-5c1e-4a7e-9a55-0d1c2b3a4f5e'
    m.ask.mockResolvedValue({ id: askId })
    const next = { id: 'c', baseRevision: 0, type: 'next' }
    const ask = await call(routes.asks.POST, {
      method: 'POST',
      params: { code: CODE },
      body: next,
    })
    const answer = await call(routes.answer.POST, {
      method: 'POST',
      params: { code: CODE, askId },
      body: { isAccepted: true },
    })

    expect([removed, host, ask, answer].map(({ status }) => status)).toEqual([
      204, 204, 201, 204,
    ])
    expect(m.remove).toHaveBeenCalledWith('u1', CODE, 'target')
    expect(m.makeHost).toHaveBeenCalledWith('u1', CODE, 'target')
    expect(m.ask).toHaveBeenCalledWith('u1', CODE, next)
    expect(m.answer).toHaveBeenCalledWith('u1', CODE, askId, true)
  })
})

describe('GET /api/party-rooms/:code/events', () => {
  it('authorizes, then streams with the snapshot callback and abort signal', async () => {
    const getInitialEvents = vi.fn()
    m.authorizeStream.mockResolvedValue({ getInitialEvents })
    m.stream.mockResolvedValue(
      new Response('x', { headers: { 'Content-Type': 'text/event-stream' } })
    )

    const res = await call(routes.events.GET, { params: { code: CODE } })

    expect(m.authorizeStream).toHaveBeenCalledWith('u1', CODE)
    expect(m.stream).toHaveBeenCalledWith(
      expect.objectContaining({ code: CODE, getInitialEvents })
    )
    expect(m.stream.mock.calls[0][0].signal).toBeInstanceOf(AbortSignal)
    expect(res.headers.get('Content-Type')).toBe('text/event-stream')
  })

  it('answers 403 and never opens the stream for a non-member', async () => {
    m.authorizeStream.mockRejectedValue(authForbidden())

    const res = await call(routes.events.GET, { params: { code: CODE } })

    expect(res.status).toBe(403)
    expect(m.stream).not.toHaveBeenCalled()
  })
})

describe('POST /api/party-rooms/:code/commands', () => {
  const send = (body: unknown) =>
    call(routes.commands.POST, {
      method: 'POST',
      params: { code: CODE },
      body,
    })

  it('sequences a command for the session user and returns the revision', async () => {
    m.submit.mockResolvedValue({ revision: 5, isDuplicate: false })
    const command = {
      id: 'c1',
      baseRevision: 4,
      type: 'seek',
      payload: { position: 30 },
    }

    const res = await send(command)

    expect(res.status).toBe(200)
    expect(m.submit).toHaveBeenCalledWith('u1', CODE, command)
    expect((await res.json()).data).toEqual({ revision: 5, isDuplicate: false })
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  })

  it('400s an invalid command without calling the service', async () => {
    for (const body of [
      { id: 'c1', baseRevision: 0, type: 'explode' },
      { id: 'c1', baseRevision: 0, type: 'seek' },
      { id: 'c1', baseRevision: -1, type: 'pause' },
    ]) {
      expect((await send(body)).status).toBe(400)
    }
    expect(m.submit).not.toHaveBeenCalled()
  })

  it('answers 409 with the current revision for a stale command', async () => {
    m.submit.mockRejectedValue(partyStaleRevision(CODE, 9))

    const res = await send({ id: 'c1', baseRevision: 0, type: 'pause' })

    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.code).toBe('PARTY_STALE_REVISION')
    expect(JSON.stringify(body)).toContain('"currentRevision":9')
  })

  it('answers 403 when the role lacks the permission', async () => {
    m.submit.mockRejectedValue(authForbidden())
    const res = await send({ id: 'c1', baseRevision: 0, type: 'pause' })
    expect(res.status).toBe(403)
  })
})

describe('chat', () => {
  const say = (text: unknown) =>
    call(routes.chat.POST, {
      method: 'POST',
      params: { code: CODE },
      body: { text },
    })

  it('answers the message, trimmed, uncached', async () => {
    m.say.mockResolvedValue({ id: 'm1' })
    const response = await say('  hi  ')
    expect(response.status).toBe(201)
    expect(response.headers.get('cache-control')).toContain('no-store')
    expect(m.say).toHaveBeenCalledWith('u1', CODE, 'hi')
  })

  it.each([[''], ['   '], ['x'.repeat(501)], [7]])(
    'rejects %j',
    async (text) => {
      expect((await say(text)).status).toBe(400)
      expect(m.say).not.toHaveBeenCalled()
    }
  )
})
