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
import { markLoadFailure } from '@lib/observability/load-failure'
import { runWithRequestTiming } from '@lib/observability/request-timing'
import { releaseCacheControl } from '@anime/utils/episode-release'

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
      'public, max-age=60, s-maxage=86400, stale-while-revalidate=86400'
    )
  })

  it.each(['/manga/123/slug', '/manga/123/slug/characters'])(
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
    expect(cacheControl(res)).toContain('s-maxage=')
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

  it.each(['/manga/abc', '/partials/x', '/showcases', '/api/anime'])(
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
    expect(resolveHtmlCacheProfile('/calendar')).toEqual({
      browser: 60,
      edge: 3600,
      swr: 300,
    })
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

const DAY = { browser: 60, edge: 86400, swr: 86400 }
const HOUR = { browser: 60, edge: 3600, swr: 86400 }

describe('entity detail pages', () => {
  it.each([
    '/anime/1/cowboy-bebop',
    '/anime/1/cowboy-bebop/characters',
    '/character/5/spike',
    '/character/5/spike/voices',
    '/staff/9/name',
    '/studio/1/sunrise',
    '/magazine/1/afternoon',
    '/artist/1/nana-mizuki',
    '/music/1/gurenge',
    '/partials/anime/1/cowboy-bebop/staff',
  ])('keeps %s for a day', (path) => {
    expect(resolveHtmlCacheProfile(path)).toEqual(DAY)
    const res = applyHtmlCache(html(), anon(path))
    expect(res.headers.get('Cache-Tag')).toBe('html')
  })

  it.each([
    '/anime/1/cowboy-bebop/episodes',
    '/partials/anime/1/cowboy-bebop/episodes',
    '/manga/2/berserk',
    '/manga/2/berserk/characters',
    '/manga/2/berserk/chapters',
    '/anime/1/episode/3',
    '/anime/1',
    '/manga/123',
    '/music/1',
    '/music',
    '/search/anime',
    '/partials/home/dossier/manga',
  ])('keeps %s at one hour', (path) => {
    expect(resolveHtmlCacheProfile(path)).toEqual(HOUR)
  })

  it('is what a release has to be further than to leave the default', () => {
    const now = Date.parse('2026-01-01T00:00:00Z')
    const airsIn = (seconds: number) => ({
      airsAt: new Date(now + seconds * 1000).toISOString(),
      isEstimated: false,
      isDayKnown: true,
      isTimeKnown: true,
    })
    const { edge, swr } = resolveHtmlCacheProfile('/anime/1/x') ?? DAY
    expect(releaseCacheControl([airsIn(edge + swr)], now)).toBeDefined()
    expect(releaseCacheControl([airsIn(edge + swr + 1)], now)).toBeUndefined()
  })
})

describe('showcase and design system', () => {
  it.each(['/showcase', '/design-system'])('caches %s as static', (path) => {
    expect(resolveHtmlCacheProfile(path)).toEqual(HOUR)
  })
})

describe('party lobby', () => {
  it('keeps the lobby for a minute: it lists open rooms', () => {
    const res = applyHtmlCache(html(), anon('/party'))

    expect(cacheControl(res)).toBe(
      'public, max-age=30, s-maxage=60, stale-while-revalidate=60'
    )
    expect(res.headers.get('Cache-Tag')).toBe('html')
    expect(isCacheableHtmlRequest('/party', null, '?utm=1')).toBe(true)
  })

  it.each(['/party/ABC123', '/party/'])('never caches %s', (path) => {
    expect(resolveHtmlCacheProfile(path)).toBeUndefined()
  })

  it.each(['?code=ABC123', '?code=', '?a=1&code=x'])(
    'never caches the lobby with %s',
    (search) => {
      expect(isCacheableHtmlRequest('/party', null, search)).toBe(false)
      const res = applyHtmlCache(html(), { ...anon('/party'), search })
      expect(cacheControl(res)).toBeNull()
      expect(res.headers.get('Cache-Tag')).toBeNull()
    }
  )

  it('is private for a signed-in visitor with a code', () => {
    const res = applyHtmlCache(html(), {
      ...anon('/party'),
      search: '?code=ABC123',
      hasAuthCookie: true,
    })

    expect(cacheControl(res)).toBe('private, no-cache')
  })

  it('leaves the code parameter alone elsewhere', () => {
    expect(isCacheableHtmlRequest('/anime/1/x', null, '?code=a')).toBe(true)
  })
})

describe('a page with a section that failed to load', () => {
  const SHORT = 'public, max-age=30, s-maxage=300, stale-while-revalidate=0'
  const failing = (pathname: string, response = html()) =>
    runWithRequestTiming(() => {
      markLoadFailure(new Error('db'))
      return applyHtmlCache(response, anon(pathname))
    })

  it.each(['/anime/1/x', '/staff/9/name', '/music/1/gurenge', '/about'])(
    'is kept briefly at %s',
    (pathname) => {
      const res = failing(pathname)

      expect(cacheControl(res)).toBe(SHORT)
      expect(res.headers.get('Cache-Tag')).toBe('html')
    }
  )

  it('keeps the Cache-Control the route set', () => {
    const set = html(200, { 'Cache-Control': 'private, no-store' })

    expect(cacheControl(failing('/anime/1/x', set))).toBe('private, no-store')
  })

  it('does not make an uncacheable page cacheable', () => {
    expect(cacheControl(failing('/api/anime'))).toBeNull()
  })

  const LONG_RELEASE = 'public, max-age=60, s-maxage=3600'
  const set = (value: string, status = 200) =>
    html(status, { 'Cache-Control': value })

  it.each(['/anime/1/x', '/partials/anime/1/x/characters'])(
    'cuts a longer release window short at %s',
    (pathname) => {
      const res = failing(pathname, set(LONG_RELEASE))

      expect(cacheControl(res)).toBe(SHORT)
      expect(res.headers.get('Cache-Tag')).toBe('html')
    }
  )

  it.each([
    'public, max-age=60, s-maxage=120',
    'public, max-age=60, s-maxage=300',
    'public, max-age=3600',
    'private, max-age=60, s-maxage=3600',
    'public, no-cache, s-maxage=3600',
    'public, no-store, s-maxage=3600',
  ])('keeps the route header %s', (value) => {
    const res = failing('/anime/1/x', set(value))

    expect(cacheControl(res)).toBe(value)
    expect(res.headers.get('Cache-Tag')).toBeNull()
  })

  it('keeps the route header of a non-200', () => {
    const res = failing('/anime/1/x', set(LONG_RELEASE, 404))

    expect(cacheControl(res)).toBe(LONG_RELEASE)
  })

  it('keeps a longer release window when nothing failed', () => {
    const res = runWithRequestTiming(() =>
      applyHtmlCache(set(LONG_RELEASE), anon('/anime/1/x'))
    )

    expect(cacheControl(res)).toBe(LONG_RELEASE)
    expect(res.headers.get('Cache-Tag')).toBeNull()
  })

  it('does not outlive its request', () => {
    failing('/anime/1/x')

    const res = runWithRequestTiming(() =>
      applyHtmlCache(html(), anon('/anime/1/x'))
    )

    expect(cacheControl(res)).toContain('s-maxage=86400')
  })
})

describe('chosen view', () => {
  const cookie = 'anidev-view=48.en'
  const request = (cookieHeader?: string, edgeView: string | null = null) => {
    const response = applyHtmlCache(
      new Response('<html></html>', {
        headers: {
          'content-type': 'text/html',
          'Cache-Control': 'public, s-maxage=3600',
        },
      }),
      {
        method: 'GET',
        pathname: '/news',
        search: '',
        hasAuthCookie: false,
        cookieHeader,
        edgeView,
      }
    )
    return response.headers.get('Cache-Control')
  }

  it('shares a page only when the URL names the view drawn', () => {
    expect(isCacheableHtmlRequest('/news', cookie, '', '48.en')).toBe(true)
    expect(isCacheableHtmlRequest('/news', cookie)).toBe(false)
    expect(isCacheableHtmlRequest('/news', '', '', '48.en')).toBe(false)
  })

  it('unshares a mismatch even over a header the route set', () => {
    expect(request(cookie, '48.en')).toBe('public, s-maxage=3600')
    expect(request(cookie)).toBe('private, no-store')
    expect(request(undefined, '48.en')).toBe('private, no-store')
  })
})
