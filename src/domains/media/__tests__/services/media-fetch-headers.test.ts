/**
 * Unit tests for {@link upstreamHeaders}: Wikimedia gets an honest client
 * name (its robot policy answers spoofed browsers with 429), every other
 * host keeps the browser-like headers.
 *
 * @module domains/media/__tests__/services/media-fetch-headers
 */
import { describe, expect, it } from 'vitest'
import { upstreamHeaders } from '@media/services/media-fetch/headers'

const ACCEPT = 'image/*'

describe('upstreamHeaders', () => {
  it.each([
    'https://commons.wikimedia.org/wiki/Special:FilePath/Logo.svg?width=600',
    'https://upload.wikimedia.org/wikipedia/commons/7/7b/Logo.svg',
    'https://uploads.mangadex.org/covers/a/b.jpg.512.jpg',
  ])('names the client and drops the referer for %s', (url) => {
    const headers = upstreamHeaders(url, ACCEPT)
    // Wikimedia's policy asks for a way to reach the operator.
    expect(headers['User-Agent']).toBe(
      'AniDevMediaProxy/1.0 (+https://anidev.app)'
    )
    expect(headers.Referer).toBeUndefined()
    expect(headers.Accept).toBe(ACCEPT)
  })

  it('keeps browser headers for anime CDNs and look-alike hosts', () => {
    for (const url of [
      'https://artworks.thetvdb.com/banners/v4/series/1/clearlogo/a.png',
      'https://notwikimedia.org/a.png',
    ]) {
      const headers = upstreamHeaders(url, ACCEPT)
      expect(headers['User-Agent']).toMatch(/^Mozilla\//)
      expect(headers.Referer).toBe('https://myanimelist.net/')
    }
  })
})
