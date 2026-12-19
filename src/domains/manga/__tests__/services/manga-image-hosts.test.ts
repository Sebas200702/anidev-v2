/**
 * Unit tests for the manga image host profiles and guard.
 *
 * @module domains/manga/__tests__/services/manga-image-hosts
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: { NODE_ENV: 'test' } }))
const {
  getMangaImageHostProfile,
  MANGA_IMAGE_VOLATILE_CACHE_TTL_SECONDS,
  resolveMangaImageCacheTtl,
  resolveMangaImageHeaders,
} = await import('@manga/services/manga-image/hosts')
const { MANGA_IMAGE_CACHE_TTL_SECONDS } = await import(
  '@manga/cache/manga-image-cache/constants'
)

const REFERERS: Array<[string, string]> = [
  ['i1.mangakatana.com', 'https://mangakatana.com/'],
  ['cdn.readdetectiveconan.com', 'https://mangapill.com/'],
  ['cdn1.intomanga.com', 'https://inmanga.com/'],
  ['static.mangaflix.net', 'https://mangaflix.net/'],
  ['img.movietop.cc', 'https://www.novelcool.com/'],
]

describe('manga image host profiles', () => {
  it.each(REFERERS)('gives %s its default Referer', (host, referer) => {
    expect(resolveMangaImageHeaders(host, undefined)).toMatchObject({
      Referer: referer,
    })
  })

  it('lets the scraper page headers win over the profile default', () => {
    const headers = resolveMangaImageHeaders('i1.mangakatana.com', {
      Referer: 'https://other.example/',
    })
    expect(headers.Referer).toBe('https://other.example/')
  })

  it.each([
    'uploads.mangadex.org',
    'cmdxd98sb0x3yprd.mangadex.network',
    'x.movietop.cc',
  ])('accepts %s without throwing', (host) => {
    expect(() => resolveMangaImageHeaders(host, undefined)).not.toThrow()
  })

  it.each([
    'movietop.cc.evil.com',
    'evilmovietop.cc',
    'mangakatana.com.evil.com',
    'cdn.readdetectiveconan.com.evil.com',
    'evil-intomanga.com',
    'mangadex.network.evil.com',
  ])('does not hand profile data to look-alike %s', (host) => {
    expect(getMangaImageHostProfile(host)).toBeUndefined()
    expect(resolveMangaImageHeaders(host, undefined).Referer).toBeUndefined()
  })

  it.each(['127.0.0.1', 'localhost', '10.0.0.5', 'img.internal', '[::1]'])(
    'rejects %s',
    (host) => {
      expect(() => resolveMangaImageHeaders(host, undefined)).toThrow()
    }
  )
})

describe('manga image cache ttl', () => {
  it('caps signed/expiring hosts to at most one hour', () => {
    const ttl = resolveMangaImageCacheTtl('abc.mangadex.network')
    expect(ttl).toBe(MANGA_IMAGE_VOLATILE_CACHE_TTL_SECONDS)
    expect(ttl).toBeLessThanOrEqual(3600)
    expect(ttl).toBeLessThan(MANGA_IMAGE_CACHE_TTL_SECONDS)
  })

  it('keeps the default ttl for stable hosts', () => {
    expect(resolveMangaImageCacheTtl('i1.mangakatana.com')).toBe(
      MANGA_IMAGE_CACHE_TTL_SECONDS
    )
    expect(resolveMangaImageCacheTtl('mangadex.network.evil.com')).toBe(
      MANGA_IMAGE_CACHE_TTL_SECONDS
    )
  })
})

describe('MangaDex@Home user agent', () => {
  it('sends a non-browser User-Agent (browser UAs get 404 on cold pages)', () => {
    const headers = resolveMangaImageHeaders('abc.mangadex.network', undefined)
    expect(headers['User-Agent']).toMatch(/^AniDev\//)
    expect(headers['User-Agent']).not.toMatch(/Mozilla/)
  })

  it('leaves other hosts on the default browser-like agent', () => {
    const headers = resolveMangaImageHeaders('i1.mangakatana.com', undefined)
    expect(headers['User-Agent']).toBeUndefined()
  })
})
