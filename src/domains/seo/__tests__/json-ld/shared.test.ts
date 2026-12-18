import { describe, expect, it } from 'vitest'
import {
  absoluteUrl,
  buildJsonLdGraph,
  pruneJsonLd,
  serializeJsonLd,
} from '@seo/utils/json-ld'

describe('absoluteUrl', () => {
  it('resolves paths against the site base, with or without a trailing slash', () => {
    expect(absoluteUrl('https://anidev.app', '/anime/1/x')).toBe(
      'https://anidev.app/anime/1/x'
    )
    expect(absoluteUrl('https://anidev.app/', '/media/a.jpg')).toBe(
      'https://anidev.app/media/a.jpg'
    )
  })

  it('keeps an absolute URL untouched and maps an empty path to the origin', () => {
    expect(absoluteUrl('https://anidev.app', 'https://cdn.x/a.png')).toBe(
      'https://cdn.x/a.png'
    )
    expect(absoluteUrl('https://anidev.app', '')).toBe('https://anidev.app/')
  })

  it('is undefined for a missing path', () => {
    expect(absoluteUrl('https://anidev.app', null)).toBeUndefined()
    expect(absoluteUrl('https://anidev.app', undefined)).toBeUndefined()
  })
})

describe('pruneJsonLd', () => {
  it('drops null, undefined, empty strings, empty arrays and empty objects', () => {
    expect(
      pruneJsonLd({
        '@type': 'Thing',
        a: null,
        b: undefined,
        c: '  ',
        d: [],
        e: {},
        f: [null, 'x', ''],
        g: { h: null },
        keep: 0,
        flag: false,
      })
    ).toEqual({ '@type': 'Thing', f: ['x'], keep: 0, flag: false })
  })

  it('drops a nested node left with only its @type', () => {
    expect(
      pruneJsonLd({ '@type': 'A', child: { '@type': 'B', name: null } })
    ).toEqual({ '@type': 'A' })
  })
})

describe('buildJsonLdGraph', () => {
  it('wraps pruned nodes in one @graph and skips empty ones', () => {
    expect(
      buildJsonLdGraph([
        { '@type': 'Movie', name: 'A', x: null },
        undefined,
        { '@type': 'Empty' },
      ])
    ).toEqual({
      '@context': 'https://schema.org',
      '@graph': [{ '@type': 'Movie', name: 'A' }],
    })
  })
})

describe('serializeJsonLd', () => {
  it('escapes </script> so it cannot break out of the tag', () => {
    const out = serializeJsonLd({ name: '</script><script>alert(1)</script>' })
    expect(out).not.toContain('<')
    expect(out).not.toContain('>')
    expect(JSON.parse(out).name).toBe('</script><script>alert(1)</script>')
  })

  it('escapes ampersands and the JS line separators', () => {
    const out = serializeJsonLd({ name: 'A & B C D' })
    expect(out).not.toContain('&')
    expect(out).not.toContain(' ')
    expect(out).not.toContain(' ')
    expect(JSON.parse(out).name).toBe('A & B C D')
  })

  it('escapes html comment openers', () => {
    expect(serializeJsonLd({ a: '<!--' })).not.toContain('<!--')
  })
})
