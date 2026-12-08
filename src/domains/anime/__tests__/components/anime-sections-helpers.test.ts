import { describe, expect, it } from 'vitest'
import { pickJapaneseVoiceActor } from '@anime/components/anime-cast/helpers'
import {
  getGalleryFilters,
  isVideoMedia,
} from '@anime/components/anime-media-gallery/helpers'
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

  it('hides filters that would be empty', () => {
    expect(getGalleryFilters(animeMediaFixture).map(({ id }) => id)).toContain(
      'videos'
    )
    expect(
      getGalleryFilters(animeMediaFixture.slice(1)).map(({ id }) => id)
    ).not.toContain('videos')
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
      streams: [],
      audioUrl: '/media/music/1/audio',
      coverUrl: '/media/music/1/cover?w=112',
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
          artists: [],
          streams: [],
          audioUrl: '/media/music/9/audio',
          coverUrl: '/media/music/9/cover?w=112',
        },
      ],
      endings: [],
    })
    expect(row).toMatchObject({ label: 'OP 3', song: 'Tank!' })
    expect(row.artist).toBeUndefined()
    expect(row.episodes).toBeUndefined()
  })

  it('prefers linked artists over the title and keeps the first portrait', () => {
    const [row] = buildThemeRows({
      openings: [
        {
          order: 1,
          title: 'again',
          type: 'opening',
          episodes: null,
          url: 'https://anidev.app/music/3434',
          artists: [
            { name: 'SID', imageUrl: null },
            { name: 'Yui', imageUrl: '/media/staff/5287/poster/small' },
          ],
          streams: [],
          audioUrl: '/media/music/3434/audio',
          coverUrl: '/media/music/3434/cover?w=112',
        },
      ],
      endings: [],
    })
    expect(row).toMatchObject({
      song: 'again',
      artist: 'SID, Yui',
      artistImageUrl: '/media/staff/5287/poster/small',
    })
  })

  it('carries the store links and the audio preview', () => {
    const streams = [{ provider: 'spotify', url: 'https://open.spotify.com/x' }]
    const [row] = buildThemeRows({
      openings: [
        {
          order: 1,
          title: 'again',
          type: 'opening',
          episodes: null,
          url: 'https://anidev.app/music/3434',
          artists: [],
          streams,
          audioUrl: '/media/music/3434/audio',
          coverUrl: '/media/music/3434/cover?w=112',
        },
      ],
      endings: [],
    })
    expect(row).toMatchObject({
      streams,
      audioUrl: '/media/music/3434/audio',
      coverUrl: '/media/music/3434/cover?w=112',
    })
  })
})
