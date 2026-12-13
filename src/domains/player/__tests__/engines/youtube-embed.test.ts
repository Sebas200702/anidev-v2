/**
 * Embed URL of the trailer iframe: our UI owns every control.
 *
 * @module domains/player/__tests__/engines/youtube-embed
 */
import { buildEmbedUrl } from '@player/engines/youtube/embed'
import { describe, expect, it } from 'vitest'

describe('buildEmbedUrl', () => {
  const params = new URL(buildEmbedUrl('abc', 'https://anidev.app', 0))
    .searchParams

  it('hides every native control and chrome the embed allows', () => {
    expect(params.get('controls')).toBe('0')
    expect(params.get('disablekb')).toBe('1')
    expect(params.get('fs')).toBe('0')
    expect(params.get('modestbranding')).toBe('1')
    expect(params.get('rel')).toBe('0')
    expect(params.get('iv_load_policy')).toBe('3')
  })

  it('keeps the JS API origin and the start offset', () => {
    expect(params.get('enablejsapi')).toBe('1')
    expect(params.get('origin')).toBe('https://anidev.app')
    const start = new URL(buildEmbedUrl('abc', 'https://x.app', 12.9))
    expect(start.searchParams.get('start')).toBe('12')
  })
})
