/**
 * Tests for the `Server-Timing` response helper.
 *
 * @module middleware/__tests__/server-timing
 */
import { describe, expect, it } from 'vitest'
import {
  recordTiming,
  runWithRequestTiming,
} from '@lib/observability/request-timing'
import { applyServerTiming } from '@middleware/request-timing'

describe('applyServerTiming', () => {
  it('sets Server-Timing with db, cache and app entries', async () => {
    await runWithRequestTiming(async () => {
      recordTiming('db', 3)
      recordTiming('cache', 1)
      const response = applyServerTiming(new Response('x'), '/api/anime')
      const value = response.headers.get('Server-Timing') ?? ''
      expect(value).toContain('db;dur=3.0;desc="1 queries"')
      expect(value).toContain('cache;dur=1.0;desc="1 ops"')
      expect(value).toMatch(/app;dur=\d+\.\d$/)
    })
  })

  it('appends to a Server-Timing header set by the route', async () => {
    await runWithRequestTiming(async () => {
      const response = new Response('x', {
        headers: { 'Server-Timing': 'x;dur=1' },
      })
      applyServerTiming(response, '/api/anime')
      expect(response.headers.get('Server-Timing')).toMatch(
        /^x;dur=1, app;dur=/
      )
    })
  })

  it('returns non-Response values and immutable responses untouched', () => {
    expect(applyServerTiming('next-result', '/')).toBe('next-result')
    const redirect = Response.redirect('http://localhost/', 302)
    expect(() => applyServerTiming(redirect, '/')).not.toThrow()
  })
})

describe('applyServerTiming exclusions', () => {
  const run = (pathname: string, headers?: Record<string, string>) =>
    runWithRequestTiming(async () => {
      recordTiming('db', 1)
      return applyServerTiming(new Response('x', { headers }), pathname)
    })

  it.each(['/api/auth/login', '/api/auth/register', '/api/user/me'])(
    'emits nothing for %s',
    async (pathname) => {
      const response = await run(pathname)
      expect(response.headers.has('Server-Timing')).toBe(false)
    }
  )

  it('emits nothing when Cache-Control is public', async () => {
    const response = await run('/api/anime', {
      'Cache-Control': 'public, max-age=60, s-maxage=300',
    })
    expect(response.headers.has('Server-Timing')).toBe(false)
  })

  it('still emits for private or absent Cache-Control', async () => {
    const priv = await run('/api/anime', {
      'Cache-Control': 'private, no-store',
    })
    const none = await run('/api/anime')
    expect(priv.headers.has('Server-Timing')).toBe(true)
    expect(none.headers.has('Server-Timing')).toBe(true)
  })
})
