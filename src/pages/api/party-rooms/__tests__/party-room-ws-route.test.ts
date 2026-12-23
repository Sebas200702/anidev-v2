/**
 * Route test for `GET /api/party-rooms/:code/ws`: same refusals as the SSE
 * route, plus the handshake checks, then a one-time upgrade ticket.
 *
 * @module pages/api/party-rooms/__tests__/party-room-ws-route
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authForbidden } from '@shared/errors/auth-errors'
import { WS_TICKET_HEADER, takeTicket } from '@lib/ws'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const m = vi.hoisted(() => ({ authorizeStream: vi.fn() }))
vi.mock('@party/services/room', () => ({
  partyRoomService: { authorizeStream: m.authorizeStream },
}))
vi.mock('@party/events/hub', () => ({ subscribeToRoom: vi.fn() }))

const { GET } = await import('@/pages/api/party-rooms/[code]/ws')

const CODE = 'ABCD2345'
type RouteFn = (ctx: unknown) => Promise<Response>

const call = ({
  headers = { upgrade: 'websocket', origin: 'http://localhost:4321' },
  locals = { user: { id: 'u1' } },
}: {
  headers?: Record<string, string>
  locals?: Record<string, unknown>
} = {}) =>
  (GET as unknown as RouteFn)({
    request: new Request(`http://localhost:4321/api/party-rooms/${CODE}/ws`, {
      headers,
    }),
    params: { code: CODE },
    locals,
  })

beforeEach(() => vi.clearAllMocks())

describe('GET /api/party-rooms/:code/ws', () => {
  it('authorizes like the SSE route, then answers with a one-time ticket', async () => {
    m.authorizeStream.mockResolvedValue({ getInitialEvents: vi.fn() })

    const res = await call()

    expect(m.authorizeStream).toHaveBeenCalledWith('u1', CODE)
    expect(res.status).toBe(204)
    const attach = takeTicket(res.headers.get(WS_TICKET_HEADER))
    expect(attach).toBeTypeOf('function')
    expect(takeTicket(res.headers.get(WS_TICKET_HEADER))).toBeUndefined()
  })

  it('answers 401 without a session and never authorizes', async () => {
    const res = await call({ locals: {} })

    expect(res.status).toBe(401)
    expect(m.authorizeStream).not.toHaveBeenCalled()
    expect(res.headers.get(WS_TICKET_HEADER)).toBeNull()
  })

  it('answers 403 for a non-member, with the status the SSE route uses', async () => {
    m.authorizeStream.mockRejectedValue(authForbidden())

    const res = await call()

    expect(res.status).toBe(403)
    expect(res.headers.get(WS_TICKET_HEADER)).toBeNull()
  })

  it('answers 426 to a plain GET', async () => {
    const res = await call({ headers: {} })

    expect(res.status).toBe(426)
    expect(m.authorizeStream).not.toHaveBeenCalled()
  })

  it('answers 403 to a handshake from another site', async () => {
    const res = await call({
      headers: { upgrade: 'websocket', origin: 'https://evil.example' },
    })

    expect(res.status).toBe(403)
    expect(m.authorizeStream).not.toHaveBeenCalled()
  })
})
