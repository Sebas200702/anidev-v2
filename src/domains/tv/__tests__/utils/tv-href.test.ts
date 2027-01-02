/** Specs of the TV routes. */
import { toTvHref } from '@tv/utils/tv-href'
import { describe, expect, it } from 'vitest'

describe('toTvHref', () => {
  it.each([
    ['/anime/52991/episode/7', '/tv/anime/52991/episode/7'],
    ['/anime/52991/frieren', '/tv/anime/52991'],
    ['/anime/52991', '/tv/anime/52991'],
    ['/anime/52991/frieren/episodes?page=2', '/tv/anime/52991'],
    ['/manga/2/chapter/9', '/tv/manga/2/chapter/9'],
    ['/manga/2/chapter/n10.5', '/tv/manga/2/chapter/n10.5'],
    ['/manga/2/berserk', '/tv/manga/2'],
    ['/music/7/tank', '/tv/music/7'],
  ])('sends %s to %s', (href, expected) => {
    expect(toTvHref(href)).toBe(expected)
  })

  it.each(['/news/4', '/anime', '/anime/abc', 'https://x.com/anime/1'])(
    'has no TV page for %s',
    (href) => {
      expect(toTvHref(href)).toBeUndefined()
    }
  )
})
