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

const anon = (
  pathname: string,
  method = 'GET',
  cookieHeader: string | null = null
) => ({
  method,
  pathname,
  hasAuthCookie: false,
  cookieHeader,
})

const cacheControl = (res: Response) => res.headers.get('Cache-Control')

describe('applyHtmlCache', () => {
  it('makes an anonymous catalog page edge-cacheable without browser caching', () => {
    const res = applyHtmlCache(html(), anon('/anime/1/naruto'))

    expect(cacheControl(res)).toBe(
      'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'
    )
  })

  it.each(['/manga/123', '/manga/123/slug', '/manga/123/slug/characters'])(
    'caches the manga detail path %s at the edge without browser caching',
    (pathname) => {
      expect(cacheControl(applyHtmlCache(html(), anon(pathname)))).toBe(
        'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'
      )
    }
  )

  it.each(['/manga/123/chapter/456', '/manga/123/chapter'])(
    'never caches the chapter reader %s',
    (pathname) => {
      expect(cacheControl(applyHtmlCache(html(), anon(pathname)))).toBeNull()
    }
  )

  it('leaves a manga page untouched when the language cookie is sent', () => {
    const res = applyHtmlCache(
      html(),
      anon('/manga/123/slug', 'GET', 'a=1; manga-language=en')
    )

    expect(cacheControl(res)).toBeNull()
  })

  it('ignores a lookalike cookie name on manga pages', () => {
    const res = applyHtmlCache(
      html(),
      anon('/manga/123/slug', 'GET', 'x-manga-language=en')
    )

    expect(cacheControl(res)).toContain('public')
  })

  it('still caches catalog pages when the manga language cookie is sent', () => {
    const res = applyHtmlCache(
      html(),
      anon('/anime/1/x', 'GET', 'manga-language=en')
    )

    expect(cacheControl(res)).toContain('public')
  })

  it.each([
    '/anime',
    '/character/5/x',
    '/staff/9',
    '/studio/1',
    '/magazine/1',
    '/artist/1',
    '/music/1',
    '/music/1/gurenge',
    '/artist/1/nana-mizuki',
  ])('caches the catalog path %s', (pathname) => {
    expect(cacheControl(applyHtmlCache(html(), anon(pathname)))).toContain(
      'public'
    )
  })

  it('gives the home page its own edge window without browser caching', () => {
    const res = applyHtmlCache(html(), anon('/'))

    expect(cacheControl(res)).toBe(
      'public, max-age=0, s-maxage=3600, stale-while-revalidate=300'
    )
  })

  it('caches static pages at the edge without browser caching', () => {
    const res = applyHtmlCache(html(), anon('/about'))

    expect(cacheControl(res)).toBe(
      'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'
    )
  })

  it.each(['/anime/1/x', '/', '/search'])(
    'stamps private, no-store on authenticated HTML for %s',
    (pathname) => {
      const res = applyHtmlCache(html(), {
        ...anon(pathname),
        hasAuthCookie: true,
      })

      expect(cacheControl(res)).toBe('private, no-store')
    }
  )

  it('keeps an existing Cache-Control on authenticated HTML responses', () => {
    const res = applyHtmlCache(
      html(200, { 'Cache-Control': 'private, max-age=30' }),
      {
        ...anon('/anime/1/x'),
        hasAuthCookie: true,
      }
    )

    expect(cacheControl(res)).toBe('private, max-age=30')
  })

  it('leaves authenticated non-HTML responses untouched', () => {
    const json = new Response('{}', {
      headers: { 'content-type': 'application/json' },
    })

    const res = applyHtmlCache(json, {
      ...anon('/api/user/profile'),
      hasAuthCookie: true,
    })

    expect(cacheControl(res)).toBeNull()
  })

  it.each([
    '/manga',
    '/manga/abc',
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
