import { describe, expect, it } from 'vitest'
import { pickJapaneseVoiceActor } from '@anime/components/anime-cast/helpers'
import {
  getGalleryFilters,
  isVideoMedia,
  splitGalleryMedia,
} from '@anime/components/anime-media-gallery/helpers'
import { flattenRelations } from '@anime/components/anime-related/helpers'
import { buildThemeRows } from '@anime/components/anime-themes/helpers'
import {
  animeCharactersFixture,
  animeFullFixture,
  animeMediaFixture,
} from '@anime/fixtures'

describe('pickJapaneseVoiceActor', () => {
  it('picks the Japanese voice actor', () => {
    expect(
      pickJapaneseVoiceActor(animeCharactersFixture[0].voiceActors)?.name
    ).toBe('Koichi Yamadera')
  })

  it('returns undefined without a Japanese voice', () => {
    expect(pickJapaneseVoiceActor(null)).toBeUndefined()
    expect(
      pickJapaneseVoiceActor(
        animeCharactersFixture[0].voiceActors?.filter(
          ({ language }) => language !== 'Japanese'
        )
      )
    ).toBeUndefined()
  })
})

describe('media gallery helpers', () => {
  it('treats trailers as videos', () => {
    expect(isVideoMedia(animeMediaFixture[0])).toBe(true)
    expect(isVideoMedia(animeMediaFixture[1])).toBe(false)
  })

  it('features the first trailer and keeps the rest in order', () => {
    const { featured, rest } = splitGalleryMedia(animeMediaFixture)
    expect(featured?.id).toBe(1)
    expect(rest.map(({ id }) => id)).toEqual([2, 3, 4, 5, 6])
  })

  it('has no featured tile without a trailer', () => {
    const images = animeMediaFixture.slice(1)
    expect(splitGalleryMedia(images)).toEqual({
      featured: undefined,
      rest: images,
    })
  })

  it('hides filters that would be empty', () => {
    expect(getGalleryFilters(animeMediaFixture).map(({ id }) => id)).toEqual([
      'all',
      'videos',
      'images',
    ])
    expect(
      getGalleryFilters(animeMediaFixture.slice(1)).map(({ id }) => id)
    ).toEqual(['all', 'images'])
  })
})

describe('buildThemeRows', () => {
  it('labels openings and endings and splits the artist', () => {
    const rows = buildThemeRows(animeFullFixture.music)
    expect(rows[0]).toEqual({
      label: 'OP 1',
      song: '"Tank!"',
      artist: 'The Seatbelts',
      episodes: 'Eps 1-25',
      url: 'https://anidev.app/music/1',
    })
    expect(rows.map(({ label }) => label)).toEqual(['OP 1', 'ED 1', 'ED 2'])
  })

  it('keeps a title without artist and omits missing episodes', () => {
    const [row] = buildThemeRows({
      openings: [
        {
          order: 3,
          title: 'Tank!',
          type: 'opening',
          episodes: null,
          url: 'https://anidev.app/music/9',
        },
      ],
      endings: [],
    })
    expect(row).toMatchObject({ label: 'OP 3', song: 'Tank!' })
    expect(row.artist).toBeUndefined()
    expect(row.episodes).toBeUndefined()
  })
})

describe('flattenRelations', () => {
  it('flattens groups into linked cards', () => {
    expect(flattenRelations(animeFullFixture.relations)[0]).toEqual({
      relation: 'Side Story',
      title: 'Cowboy Bebop: Tengoku no Tobira',
      href: '/anime/5',
    })
  })

  it('skips entries without a title', () => {
    expect(
      flattenRelations([
        {
          relation: 'Sequel',
          entry: [
            { relatedId: 9, title: '', url: 'https://anidev.app/anime/9' },
          ],
        },
      ])
    ).toEqual([])
  })
})
