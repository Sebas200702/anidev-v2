/** Specs of the TV pages that stand for the ones of the site. */
import { describe, expect, it } from 'vitest'
import { toTvPage } from '@tv/links/util'

describe('toTvPage', () => {
  it.each([
    ['/anime/5/bebop', '/tv/anime/5'],
    ['/anime/5/episode/2', '/tv/anime/5/episode/2'],
    ['/manga/7/chapter/3', '/tv/manga/7/chapter/3'],
    ['/music/9/tank', '/tv/music/9'],
    ['/character/3/spike', '/tv/character/3'],
    ['/magazine/4/jump', '/tv/magazine/4'],
    ['/calendar?view=season', '/tv/calendar'],
    [
      '/search/anime/genre-slice-of-life',
      '/tv/explore?catalog=anime&genre=Slice+Of+Life',
    ],
    ['/search/manga', '/tv/explore?catalog=manga'],
    ['/settings', undefined],
    ['/', undefined],
    ['/tv/anime/5', undefined],
  ])('%s → %s', (href, page) => {
    expect(toTvPage(href)).toBe(page)
  })
})
