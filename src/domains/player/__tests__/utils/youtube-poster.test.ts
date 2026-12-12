import { describe, expect, it } from 'vitest'
import { getYouTubePosterUrls } from '@player/utils/youtube-poster'

describe('getYouTubePosterUrls', () => {
  it('prefers maxresdefault and falls back to hqdefault', () => {
    expect(getYouTubePosterUrls('abcdefghijk')).toEqual({
      primary: 'https://i.ytimg.com/vi/abcdefghijk/maxresdefault.jpg',
      fallback: 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg',
    })
  })
})
