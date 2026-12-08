/**
 * Tests for the shared client IP resolver.
 *
 * @module shared/__tests__/http/client-ip
 */
import { describe, expect, it } from 'vitest'
import { getClientIpFromHeaders } from '@http/client-ip'

const headers = (init: Record<string, string>) => new Headers(init)

describe('getClientIpFromHeaders', () => {
  it('prioritizes cf-connecting-ip, then x-forwarded-for, then x-real-ip', () => {
    const all = {
      'cf-connecting-ip': '203.0.113.7',
      'x-forwarded-for': '198.51.100.1, 172.71.0.5',
      'x-real-ip': '198.51.100.2',
    }
    expect(getClientIpFromHeaders(headers(all))).toBe('203.0.113.7')
    expect(
      getClientIpFromHeaders(
        headers({
          'x-forwarded-for': all['x-forwarded-for'],
          'x-real-ip': all['x-real-ip'],
        })
      )
    ).toBe('198.51.100.1')
    expect(
      getClientIpFromHeaders(headers({ 'x-real-ip': all['x-real-ip'] }))
    ).toBe('198.51.100.2')
  })

  it('falls back to loopback', () => {
    expect(getClientIpFromHeaders(headers({}))).toBe('127.0.0.1')
  })
})
