/**
 * Tests for the anonymous catalog HTML edge cache.
 *
 * @module middleware/__tests__/html-cache
 */
import { describe, expect, it } from 'vitest'
import { applyHtmlCache } from '@middleware/html-cache'

const html = (status = 200, headers: HeadersInit = {}) =>
  new Response('<html></html>', {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', ...headers },
  })

const anon = (pathname: string, method = 'GET') => ({
  method,
  pathname,
  hasAuthCookie: false,
})

const cacheControl = (res: Response) => res.headers.get('Cache-Control')

describe('applyHtmlCache', () => {
  it('makes an anonymous catalog page public with the SHORT profile', () => {
    const res = applyHtmlCache(html(), anon('/anime/1/naruto'))

    expect(cacheControl(res)).toBe(
      'public, max-age=60, s-maxage=300, stale-while-revalidate=3600'
    )
  })

  it.each([
    '/anime',
    '/character/5/x',
    '/staff/9',
    '/studio/1',
    '/magazine/1',
    '/artist/1',
    '/music/1',
  ])('caches the catalog path %s', (pathname) => {
    expect(cacheControl(applyHtmlCache(html(), anon(pathname)))).toContain(
      'public'
    )
  })

  it('gives the home page its own longer edge window', () => {
    const res = applyHtmlCache(html(), anon('/'))

    expect(cacheControl(res)).toBe(
      'public, max-age=60, s-maxage=600, stale-while-revalidate=300'
    )
  })

  it('leaves an authenticated request untouched', () => {
    const res = applyHtmlCache(html(), {
      ...anon('/anime/1/x'),
      hasAuthCookie: true,
    })

    expect(cacheControl(res)).toBeNull()
  })

  it.each([
    '/manga',
    '/manga/12/x',
    '/partials/x',
    '/showcase',
    '/api/anime',
    '/search',
    '/search/naruto',
  ])('leaves %s untouched', (pathname) => {
    expect(cacheControl(applyHtmlCache(html(), anon(pathname)))).toBeNull()
  })

  it('does not match a lookalike path prefix', () => {
    expect(cacheControl(applyHtmlCache(html(), anon('/animex')))).toBeNull()
  })

  it('leaves a non-GET request untouched', () => {
    expect(cacheControl(applyHtmlCache(html(), anon('/', 'POST')))).toBeNull()
  })

  it('leaves a non-200 response untouched', () => {
    expect(
      cacheControl(applyHtmlCache(html(404), anon('/anime/1/x')))
    ).toBeNull()
  })

  it('leaves a non-HTML response untouched', () => {
    const json = new Response('{}', {
      headers: { 'content-type': 'application/json' },
    })

    expect(cacheControl(applyHtmlCache(json, anon('/anime')))).toBeNull()
  })

  it('keeps a Cache-Control the route already set', () => {
    const res = applyHtmlCache(
      html(200, { 'Cache-Control': 'private, no-store' }),
      anon('/anime/1/x')
    )

    expect(cacheControl(res)).toBe('private, no-store')
  })

  it('marks a response that sets a cookie as no-store', () => {
    const res = applyHtmlCache(
      html(200, { 'Set-Cookie': 'a=1' }),
      anon('/anime/1/x')
    )

    expect(cacheControl(res)).toBe('no-store')
  })

  it('passes non-Response values through', () => {
    expect(applyHtmlCache('x', anon('/'))).toBe('x')
  })
})
