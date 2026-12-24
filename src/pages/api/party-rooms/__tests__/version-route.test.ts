/**
 * @module pages/api/party-rooms/__tests__/version-route.test
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const m = vi.hoisted(() => ({ setVersion: vi.fn() }))
vi.mock('@party/services/version', () => ({
  partyVersionService: { setVersion: m.setVersion },
}))

const { POST } = await import('@/pages/api/party-rooms/[code]/version')

const body = { uid: 'a', key: 'sub:en', seconds: 1402 }
const call = (sent: unknown, locals: object = { user: { id: 'u1' } }) =>
  (POST as unknown as (ctx: unknown) => Promise<Response>)({
    request: new Request('http://localhost:4321/api/party-rooms/X/version', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(sent),
    }),
    params: { code: 'ABCD2345' },
    locals,
  })

beforeEach(() => m.setVersion.mockReset())

describe('POST /api/party-rooms/:code/version', () => {
  it('hands the version over with who said it', async () => {
    expect((await call(body)).status).toBe(204)
    expect(m.setVersion).toHaveBeenCalledWith('u1', 'ABCD2345', body)
  })

  it('needs a session and a real length', async () => {
    expect((await call(body, {})).status).toBe(401)
    expect((await call({ ...body, seconds: 0 })).status).toBe(400)
    expect(m.setVersion).not.toHaveBeenCalled()
  })
})
