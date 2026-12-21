import { describe, expect, it } from 'vitest'
import {
  isCompressible,
  pickEncoding,
  rewriteLocation,
  transformHeaders,
} from '../encoding'

describe('pickEncoding', () => {
  it('prefers br over gzip', () => {
    expect(pickEncoding('gzip, deflate, br')).toBe('br')
  })
  it('falls back to gzip', () => {
    expect(pickEncoding('gzip, deflate')).toBe('gzip')
  })
  it('returns null when nothing is accepted', () => {
    expect(pickEncoding(null)).toBeNull()
    expect(pickEncoding('identity')).toBeNull()
  })
  it('honours q=0', () => {
    expect(pickEncoding('br;q=0, gzip')).toBe('gzip')
  })
})

describe('isCompressible', () => {
  it.each([
    'text/html; charset=utf-8',
    'text/css',
    'application/javascript',
    'text/javascript',
    'application/json',
    'image/svg+xml',
    'application/xml',
    'text/xml',
  ])('compresses %s', (type) => {
    expect(isCompressible(type)).toBe(true)
  })
  it.each(['image/avif', 'image/webp', 'font/woff2', 'video/mp4', null])(
    'skips %s',
    (type) => {
      expect(isCompressible(type)).toBe(false)
    }
  )
})

describe('rewriteLocation', () => {
  it('maps origin urls to the proxy', () => {
    expect(
      rewriteLocation(
        'http://127.0.0.1:4332/anime/1/x',
        'http://127.0.0.1:4332',
        'http://127.0.0.1:4340'
      )
    ).toBe('http://127.0.0.1:4340/anime/1/x')
  })
  it('keeps relative and foreign locations', () => {
    expect(rewriteLocation('/a', 'http://o', 'http://p')).toBe('/a')
    expect(rewriteLocation('https://x.dev/a', 'http://o', 'http://p')).toBe(
      'https://x.dev/a'
    )
  })
})

describe('transformHeaders', () => {
  it('sets encoding, vary, drops content-length and keeps set-cookie list', () => {
    const src = new Headers({ 'content-length': '10', etag: 'W/"a"' })
    src.append('set-cookie', 'a=1')
    src.append('set-cookie', 'b=2')
    src.set('vary', 'Accept')
    const out = transformHeaders(src, 'br')
    expect(out.get('content-encoding')).toBe('br')
    expect(out.has('content-length')).toBe(false)
    expect(out.get('vary')).toBe('Accept, accept-encoding')
    expect(out.getSetCookie()).toEqual(['a=1', 'b=2'])
    expect(out.get('etag')).toBe('W/"a"')
  })
})
