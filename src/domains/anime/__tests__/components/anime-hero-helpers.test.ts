import { describe, expect, it } from 'vitest'
import {
  buildHeroMeta,
  buildWatchHref,
  formatScore,
  pickHeroLogoUrl,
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
  })
})

describe('buildWatchHref', () => {
  it('points at the watch route under the canonical detail URL', () => {
    expect(buildWatchHref({ malId: 1, slug: 'cowboy-bebop' })).toBe(
      '/anime/1/cowboy-bebop/watch'
    )
  })
})

describe('pickHeroLogoUrl', () => {
  const item = (id: number, mediaType: string) => ({
    id,
    mediaType,
    size: 'default' as const,
    source: 'thetvdb',
    url: `/media/anime/1/${mediaType}/default/${id}?source=thetvdb`,
  })

  it('returns the first clear logo of the gallery', () => {
    expect(
      pickHeroLogoUrl([
        item(1, 'poster'),
        item(2, 'clearlogo'),
        item(3, 'ClearLogo'),
      ])
    ).toBe('/media/anime/1/clearlogo/default/2?source=thetvdb')
  })

  it('returns undefined without a logo or without media', () => {
    expect(pickHeroLogoUrl([item(1, 'clearart')])).toBeUndefined()
    expect(pickHeroLogoUrl(null)).toBeUndefined()
  })
})
