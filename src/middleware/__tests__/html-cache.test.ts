/**
 * Tests for the catalog HTML edge cache.
 *
 * @module middleware/__tests__/html-cache
 */
import { describe, expect, it } from 'vitest'
import {
  HTML_CACHE_TAG,
  applyHtmlCache,
  isCacheableHtmlRequest,
  resolveHtmlCacheProfile,
} from '@middleware/html-cache'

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

describe('applyHtmlCache Cache-Tag', () => {
  const tag = (res: Response) => res.headers.get('Cache-Tag')

  it('tags edge-cacheable HTML so a deploy can purge it by tag', () => {
    expect(tag(applyHtmlCache(html(), anon('/')))).toBe(HTML_CACHE_TAG)
    expect(HTML_CACHE_TAG).toBe('html')
  })

  it('appends to an existing Cache-Tag without duplicating', () => {
    const res = applyHtmlCache(
      html(200, { 'Cache-Tag': 'anime-1' }),
      anon('/anime/1/x')
    )
    expect(tag(res)).toBe('anime-1,html')
    expect(
      tag(applyHtmlCache(html(200, { 'Cache-Tag': 'a, html' }), anon('/')))
    ).toBe('a, html')
  })

  it('does not tag JSON responses', () => {
    const json = new Response('{}', {
      headers: { 'content-type': 'application/json' },
    })
    expect(tag(applyHtmlCache(json, anon('/anime')))).toBeNull()
  })

  it('does not tag private authenticated HTML', () => {
    const res = applyHtmlCache(html(), {
      ...anon('/onboarding/profile'),
      hasAuthCookie: true,
    })
    expect(tag(res)).toBeNull()
  })
})

describe('applyHtmlCache', () => {
  it('makes an anonymous catalog page edge- and browser-cacheable', () => {
    const res = applyHtmlCache(html(), anon('/anime/1/naruto'))

    expect(cacheControl(res)).toBe(
      'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400'
    )
  })

  it.each(['/manga/123', '/manga/123/slug', '/manga/123/slug/characters'])(
    'caches the manga detail path %s at the edge and browser',
    (pathname) => {
      expect(cacheControl(applyHtmlCache(html(), anon(pathname)))).toBe(
        'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400'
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
    '/partials/anime/1/naruto/characters',
    '/partials/home/dossier/manga',
    '/search',
    '/search/anime',
  ])('caches the catalog path %s', (pathname) => {
    expect(cacheControl(applyHtmlCache(html(), anon(pathname)))).toContain(
      'public'
    )
  })

  it('gives the home page its own edge and short browser window', () => {
    const res = applyHtmlCache(html(), anon('/'))

    expect(cacheControl(res)).toBe(
      'public, max-age=30, s-maxage=3600, stale-while-revalidate=300'
    )
  })

  it('gives the product landing the profile of the home', () => {
    const res = applyHtmlCache(html(), anon('/welcome'))

    expect(cacheControl(res)).toBe(
      cacheControl(applyHtmlCache(html(), anon('/')))
    )
    expect(isCacheableHtmlRequest('/welcome')).toBe(true)
  })

  it('caches static pages at the edge and browser', () => {
    const res = applyHtmlCache(html(), anon('/about'))

    expect(cacheControl(res)).toBe(
      'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400'
    )
  })

  it.each([
    '/anime/1/x',
    '/',
    '/about',
    '/manga/123/slug',
    '/partials/anime/1/x/staff',
  ])('public-caches catalog HTML for signed-in requests to %s', (pathname) => {
    const res = applyHtmlCache(html(), {
      ...anon(pathname),
      hasAuthCookie: true,
    })

    expect(cacheControl(res)).toContain('public')
    expect(cacheControl(res)).toContain('s-maxage=3600')
  })

  it.each([
    '/search',
    '/search/anime',
    '/onboarding/profile',
    '/manga/123/chapter/456',
  ])('stamps private, no-cache on authenticated HTML for %s', (pathname) => {
    const res = applyHtmlCache(html(), {
      ...anon(pathname),
      hasAuthCookie: true,
    })

    expect(cacheControl(res)).toBe('private, no-cache')
  })

  it('stamps private, no-cache on signed-in manga detail with language cookie', () => {
    const res = applyHtmlCache(html(), {
      ...anon('/manga/123/slug', 'GET', 'session_token=abc; manga-language=en'),
      hasAuthCookie: true,
    })

    expect(cacheControl(res)).toBe('private, no-cache')
  })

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

  it.each(['/manga/abc', '/partials/x', '/showcase', '/api/anime'])(
    'leaves %s untouched',
    (pathname) => {
      expect(cacheControl(applyHtmlCache(html(), anon(pathname)))).toBeNull()
    }
  )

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

describe('landing cache profiles', () => {
  it('keeps the anime landing short lived: it lists today', () => {
    expect(resolveHtmlCacheProfile('/anime')).toEqual({
      browser: 60,
      edge: 3600,
      swr: 300,
    })
  })

  it('keeps the calendar and its season pages short lived', () => {
    for (const path of ['/calendar', '/partials/calendar/season']) {
      expect(resolveHtmlCacheProfile(path)).toEqual({
        browser: 60,
        edge: 3600,
        swr: 300,
      })
    }
  })

  it('caches the manga and music landings as catalog pages', () => {
    for (const path of ['/manga', '/music', '/anime/1/cowboy-bebop']) {
      expect(resolveHtmlCacheProfile(path)?.swr).toBe(86400)
    }
  })
})

describe('isCacheableHtmlRequest', () => {
  it.each([
    '/',
    '/anime/1/naruto',
    '/about',
    '/manga/123/slug',
    '/partials/anime/1/naruto/characters',
    '/search',
    '/search/anime',
  ])('returns true for cacheable catalog path %s', (pathname) => {
    expect(isCacheableHtmlRequest(pathname)).toBe(true)
  })

  it.each(['/onboarding/profile', '/manga/123/chapter/456', '/api/user/me'])(
    'returns false for non-catalog path %s',
    (pathname) => {
      expect(isCacheableHtmlRequest(pathname)).toBe(false)
    }
  )

  it.each(['/search', '/search/anime'])(
    'returns false for signed-in search path %s',
    (pathname) => {
      expect(
        isCacheableHtmlRequest(pathname, 'better-auth.session_token=abc')
      ).toBe(false)
    }
  )

  it('returns false for manga detail with the manga-language cookie', () => {
    expect(
      isCacheableHtmlRequest('/manga/123/slug', 'a=1; manga-language=en')
    ).toBe(false)
  })

  it('returns true for non-manga catalog paths even with manga-language cookie', () => {
    expect(isCacheableHtmlRequest('/anime/1/x', 'manga-language=en')).toBe(true)
  })
})

describe('news pages', () => {
  it.each(['/news', '/news/4/firefly-wedding'])(
    'gives %s the short news window',
    (path) => {
      expect(resolveHtmlCacheProfile(path)).toEqual({
        browser: 60,
        edge: 900,
        swr: 300,
      })
    }
  )

  it('leaves look-alike paths alone', () => {
    expect(resolveHtmlCacheProfile('/newsletter')).toBeUndefined()
  })
})

describe('news review queue', () => {
  const paths = [
    '/news/review',
    '/news/review/',
    '/news/review/7',
    '/news/review/7/preview',
  ]

  it.each(paths)('never gives %s a public cache', (pathname) => {
    expect(resolveHtmlCacheProfile(pathname)).toBeUndefined()
    // Not cacheable also means the session is resolved there.
    expect(isCacheableHtmlRequest(pathname, null)).toBe(false)
    const res = applyHtmlCache(html(), anon(pathname))
    expect(cacheControl(res)).toBeNull()
    expect(res.headers.get('Cache-Tag')).toBeNull()
  })

  it.each(['/news', '/news/7/review', '/news/reviews-of-the-year'])(
    'keeps %s public',
    (pathname) => {
      expect(resolveHtmlCacheProfile(pathname)).toBeDefined()
    }
  )
})
