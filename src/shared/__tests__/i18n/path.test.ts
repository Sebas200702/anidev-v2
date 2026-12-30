import { describe, expect, it } from 'vitest'
import { localizeHref, splitLocalePath } from '@shared/i18n/path'

describe('splitLocalePath', () => {
  it('reads the language prefix and returns the route path', () => {
    expect(splitLocalePath('/es/anime/1')).toEqual({
      locale: 'es-419',
      path: '/anime/1',
    })
    expect(splitLocalePath('/es')).toEqual({ locale: 'es-419', path: '/' })
  })

  it('keeps English for unprefixed paths', () => {
    expect(splitLocalePath('/anime/1')).toEqual({
      locale: 'en',
      path: '/anime/1',
    })
    expect(splitLocalePath('/escape')).toEqual({
      locale: 'en',
      path: '/escape',
    })
  })

  it('never strips the prefix in front of an endpoint or a file', () => {
    for (const path of ['/es/api/user/me', '/es/media/x', '/es/favicon.ico']) {
      expect(splitLocalePath(path)).toEqual({ locale: 'en', path })
    }
  })
})

describe('localizeHref', () => {
  it('prefixes internal page links', () => {
    expect(localizeHref('/anime/1?tab=a#b', 'es-419')).toBe(
      '/es/anime/1?tab=a#b'
    )
    expect(localizeHref('/', 'es-419')).toBe('/es')
    expect(localizeHref('/?q=1', 'es-419')).toBe('/es?q=1')
  })

  it('leaves everything else alone', () => {
    const untouched = [
      'https://example.com/a',
      '//example.com/a',
      '#top',
      '?page=2',
      '/api/auth/logout',
      '/media/anime/1',
      '/og/anime/1.png',
      '/sitemap.xml',
      '/es/anime',
      '/es',
    ]
    for (const href of untouched) {
      expect(localizeHref(href, 'es-419')).toBe(href)
    }
    expect(localizeHref('/anime', 'en')).toBe('/anime')
  })
})
