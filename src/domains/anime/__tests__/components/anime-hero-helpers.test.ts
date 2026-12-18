import { describe, expect, it } from 'vitest'
import {
  buildHeroMeta,
  buildWatchHref,
  formatScore,
  pickEnglishTitle,
  pickJapaneseTitle,
} from '@anime/components/anime-hero/helpers'
import { animeFullFixture } from '@anime/fixtures'

describe('pickJapaneseTitle', () => {
  it('returns the japanese title variant', () => {
    expect(pickJapaneseTitle(animeFullFixture.titles)).toBe(
      'カウボーイビバップ'
    )
  })

  it('returns undefined when there is no japanese variant', () => {
    expect(
      pickJapaneseTitle([{ title: 'Cowboy Bebop', type: 'main' }])
    ).toBeUndefined()
  })

  it('ignores a blank japanese variant', () => {
    expect(
      pickJapaneseTitle([{ title: ' ', type: 'japanese' }])
    ).toBeUndefined()
  })
})

describe('pickEnglishTitle', () => {
  it('returns the english title variant', () => {
    expect(pickEnglishTitle(animeFullFixture.titles)).toBe('Cowboy Bebop')
  })

  it('returns undefined when there is no english variant', () => {
    expect(
      pickEnglishTitle([{ title: 'Cowboy Bebop', type: 'main' }])
    ).toBeUndefined()
  })

  it('ignores a blank english variant', () => {
    expect(pickEnglishTitle([{ title: ' ', type: 'english' }])).toBeUndefined()
  })
})

describe('buildHeroMeta', () => {
  it('joins type, season + year and status', () => {
    expect(buildHeroMeta(animeFullFixture)).toEqual([
      'TV',
      'Spring 1998',
      'Finished Airing',
    ])
  })

  it('omits unknown parts', () => {
    expect(
      buildHeroMeta({
        ...animeFullFixture,
        type: 'Unknown',
        season: 'Unknown',
        year: 0,
        status: '',
      })
    ).toEqual([])
  })

  it('keeps the year alone when the season is unknown', () => {
    expect(
      buildHeroMeta({ ...animeFullFixture, season: '', status: 'Unknown' })
    ).toEqual(['TV', '1998'])
  })
})

describe('formatScore', () => {
  it('formats with two decimals', () => {
    expect(formatScore(8.7)).toBe('8.70')
  })

  it('returns undefined for an unscored anime', () => {
    expect(formatScore(0)).toBeUndefined()
    expect(formatScore(null)).toBeUndefined()
  })
})

describe('buildWatchHref', () => {
  it('points at the first episode, the route that plays it', () => {
    expect(buildWatchHref({ malId: 1 })).toBe('/anime/1/episode/1')
  })
})
