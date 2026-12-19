/**
 * HSTS is sent only when `env.NODE_ENV` is `production`.
 *
 * @module middleware/__tests__/security-headers-hsts
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocked = vi.hoisted(() => ({ env: { NODE_ENV: 'production' } }))
vi.mock('@config/env', () => mocked)

import { applySecurityHeaders } from '@middleware/security-headers'

const run = () => applySecurityHeaders(new Response('x'), 'req-1')

beforeEach(() => {
  mocked.env.NODE_ENV = 'production'
})

describe('strict-transport-security', () => {
  it('is set in production', () => {
    expect(run().headers.get('strict-transport-security')).toBe(
      'max-age=63072000; includeSubDomains; preload'
    )
  })

  it('is omitted outside production', () => {
    mocked.env.NODE_ENV = 'development'
    expect(run().headers.get('strict-transport-security')).toBeNull()
  })
})
