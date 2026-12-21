/**
 * Unit tests for the `thumbnails` field of scraped sources.
 *
 * @module domains/streaming/__tests__/schemas/provider-resolve-thumbnails
 */
import { describe, expect, it } from 'vitest'
import { parseScrapedSources } from '@streaming/schemas/provider-resolve'

const base = {
  provider: 'hop',
  serverName: null,
  audio: 'sub',
  format: 'hls',
  quality: null,
  src: 'sealed',
  headers: null,
  priority: 10,
  audioLanguage: 'ja',
  hardsubLanguage: null,
}

describe('parseScrapedSources thumbnails', () => {
  it('keeps a valid storyboard reference', () => {
    const thumbnails = {
      url: 'https://subst.krussdomi.com/x/preview.vtt',
      headers: { Referer: 'https://krussdomi.com/' },
    }
    const parsed = parseScrapedSources([{ ...base, thumbnails }])
    expect(parsed[0]?.thumbnails).toEqual(thumbnails)
  })

  it('treats a missing or malformed field as no storyboard without dropping the source', () => {
    const parsed = parseScrapedSources([
      base,
      { ...base, provider: 'bee', thumbnails: { url: 42 } },
    ])
    expect(parsed).toHaveLength(2)
    expect(parsed.every((source) => source.thumbnails === undefined)).toBe(true)
  })
})
