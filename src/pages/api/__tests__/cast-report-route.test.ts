/**
 * Route tests for `POST /api/cast-report`.
 *
 * @module pages/api/__tests__/cast-report-route
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { info } = vi.hoisted(() => ({ info: vi.fn() }))
vi.mock('@utils/logger-util', () => ({
  logger: { info, warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))
vi.mock('@lib/cache/client', () => ({ redis: { eval: vi.fn() } }))

const { POST } = await import('@/pages/api/cast-report')
const { isPublicRoute } = await import('@config/public-routes')
const { CAST_REPORT_RATE_LIMIT, resolveRateLimit } =
  await import('@middleware/rate-limit')

const send = (body: unknown) =>
  (POST as (ctx: unknown) => Promise<Response>)({
    request: new Request('http://localhost:4321/api/cast-report', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': `CrKey/1.56 ${'x'.repeat(500)}`,
      },
      body: JSON.stringify(body),
    }),
    params: {},
  })

const report = { session: 'abc', kind: 'closed', uptime: 480, reason: 'system' }

beforeEach(() => vi.clearAllMocks())

describe('POST /api/cast-report', () => {
  it('logs the report with the device, clipped, and no unknown field', async () => {
    const response = await send({ ...report, extra: 'ignored' })

    expect(response.status).toBe(204)
    const { cast } = info.mock.calls[0]![0]
    expect(cast).toEqual({ ...report, device: expect.any(String) })
    expect(cast.device).toHaveLength(200)
  })

  it.each([
    ['an unknown kind', { ...report, kind: 'other' }],
    ['a long reason', { ...report, reason: 'x'.repeat(41) }],
    ['no session', { kind: 'closed', uptime: 1 }],
  ])('answers 400 for %s', async (_name, body) => {
    expect((await send(body)).status).toBe(400)
    expect(info).not.toHaveBeenCalled()
  })

  it('is public and has its own bucket', () => {
    expect(isPublicRoute('/api/cast-report')).toBe(true)
    expect(resolveRateLimit('/api/cast-report', '1.2.3.4', 'POST')).toEqual({
      keys: ['rl:cast-report:1.2.3.4'],
      limit: CAST_REPORT_RATE_LIMIT,
    })
  })
})
