/**
 * Tests for the public edge-cache helper.
 *
 * @module shared/__tests__/http/public-cache
 */
import { describe, expect, it } from 'vitest'
import {
  NO_STORE_CACHE_CONTROL,
  PUBLIC_CACHE_PROFILES,
  applyPublicCache,
  withPublicCache,
} from '@shared/http/public-cache'

const json = (status: number, headers?: HeadersInit) =>
  new Response('{}', { status, headers })

describe('PUBLIC_CACHE_PROFILES', () => {
  it('never lets the browser outlive the edge, nor the edge outlive swr', () => {
    for (const { browser, edge, swr } of Object.values(PUBLIC_CACHE_PROFILES)) {
      expect(browser).toBeLessThanOrEqual(edge)
      expect(edge).toBeLessThanOrEqual(swr)
    }
  })

  it('keeps the edge TTL within the shortest server cache (3600 s)', () => {
    expect(PUBLIC_CACHE_PROFILES.LONG.edge).toBeLessThanOrEqual(3600)
  })
})

describe('applyPublicCache', () => {
  it('marks a fresh 200 as public with the profile numbers', () => {
    const res = applyPublicCache(json(200), PUBLIC_CACHE_PROFILES.SHORT)

    expect(res.headers.get('Cache-Control')).toBe(
      'public, max-age=60, s-maxage=300, stale-while-revalidate=3600'
    )
  })

  it('uses the long profile numbers', () => {
    const res = applyPublicCache(json(200), PUBLIC_CACHE_PROFILES.LONG)

    expect(res.headers.get('Cache-Control')).toBe(
      'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400'
    )
  })

  it('sends no-store for a stale-serve 200', () => {
    const res = applyPublicCache(
      json(200, { 'x-stale': 'true', 'Cache-Control': 'public, max-age=9' }),
      PUBLIC_CACHE_PROFILES.SHORT
    )

    expect(res.headers.get('Cache-Control')).toBe(NO_STORE_CACHE_CONTROL)
  })

  it.each([400, 404, 500, 503])('sends no-store for a bare %i', (status) => {
    const res = applyPublicCache(json(status), PUBLIC_CACHE_PROFILES.LONG)

    expect(res.headers.get('Cache-Control')).toBe(NO_STORE_CACHE_CONTROL)
  })

  it('keeps a Cache-Control the route already set on a non-200', () => {
    const res = applyPublicCache(
      json(404, { 'Cache-Control': 'public, max-age=30' }),
      PUBLIC_CACHE_PROFILES.LONG
    )

    expect(res.headers.get('Cache-Control')).toBe('public, max-age=30')
  })

  it('never makes a response that sets a cookie public', () => {
    const res = applyPublicCache(
      json(200, { 'Set-Cookie': 'a=b' }),
      PUBLIC_CACHE_PROFILES.SHORT
    )

    expect(res.headers.get('Cache-Control')).toBe(NO_STORE_CACHE_CONTROL)
  })

  it('preserves status, body and other headers', async () => {
    const res = applyPublicCache(
      new Response('{"a":1}', {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
      PUBLIC_CACHE_PROFILES.SHORT
    )

    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('application/json')
    expect(await res.json()).toEqual({ a: 1 })
  })
})

describe('withPublicCache', () => {
  it('wraps a route and decorates its response', async () => {
    const route = withPublicCache('LONG')(async () => json(200))

    const res = await route({} as never)

    expect(res.headers.get('Cache-Control')).toContain('s-maxage=3600')
  })
})
