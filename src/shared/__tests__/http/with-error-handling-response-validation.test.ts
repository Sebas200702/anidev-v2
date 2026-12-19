/**
 * Tests that response-schema failures log field paths without received values.
 *
 * @module shared/__tests__/http/with-error-handling-response-validation
 */
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

vi.mock('@config/env', () => ({ env: { NODE_ENV: 'test' } }))

const { loggerError } = vi.hoisted(() => ({ loggerError: vi.fn() }))
vi.mock('@utils/logger-util', () => ({
  logger: { error: loggerError, warn: vi.fn(), info: vi.fn() },
}))
vi.mock('@shared/errors/capture-error', () => ({ captureError: vi.fn() }))

const { withErrorHandling } = await import('@shared/http/with-error-handling')

describe('withErrorHandling response validation logging', () => {
  it('logs issue paths and messages, never received values, and keeps a generic 500', async () => {
    const schema = z.object({
      data: z.object({
        url: z.string().regex(/^\/ok$/, 'Invalid signed stream URL'),
      }),
    })
    const route = withErrorHandling(
      async () => ({ data: { url: '/api/stream/SECRET-SIGNED' } }),
      { responseSchema: schema }
    )

    const res = await route({ locals: {} } as Parameters<typeof route>[0])
    const body = await res.json()

    expect(res.status).toBe(500)
    expect(body.error).toBe('Internal server error')
    expect(JSON.stringify(body)).not.toContain('data.url')

    const logs = loggerError.mock.calls.map(([logged]) => logged)
    expect(logs.length).toBeGreaterThan(0)
    for (const logged of logs) {
      expect(logged.err.issues).toEqual([
        { path: 'data.url', message: 'Invalid signed stream URL' },
      ])
      expect(JSON.stringify(logged)).not.toContain('SECRET-SIGNED')
    }
  })
})
