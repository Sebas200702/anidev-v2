import { describe, expect, it } from 'vitest'
import { pickJapaneseVoiceActor } from '@anime/components/anime-cast/helpers'
import {
  getGalleryFilters,
  isVideoMedia,
} from '@anime/components/anime-media-gallery/helpers'
import { buildMusicRows } from '@anime/components/anime-music/helpers'
import {
  animeCharactersFixture,
  animeFullFixture,
  animeMediaFixture,
} from '@anime/fixtures'
import type { AnimeMusic } from '@anime/types'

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

describe('buildMusicRows', () => {
  const theme = (overrides: Partial<AnimeMusic>): AnimeMusic => ({
    order: 1,
    title: 'again',
    type: 'opening',
    episodes: null,
    url: 'https://anidev.app/music/1',
    artists: [],
    streams: [],
    audioUrl: '/media/music/1/audio',
    coverUrl: '/media/music/1/cover?w=160',
    ...overrides,
  })

  it('badges openings and endings and splits the artist from the title', () => {
    const rows = buildMusicRows(animeFullFixture.music)
    expect(rows[0]).toMatchObject({
      type: 'music',
      badge: 'OP',
      title: '"Tank!"',
      subtitle: 'The Seatbelts',
      meta: 'Opening 1 · Eps 1-25',
      metaLines: ['Opening 1', 'Eps 1-25'],
      audioUrl: '/media/music/1/audio',
      imageUrl: '/media/music/1/cover?w=160',
      href: '/music/1/tank',
    })
    expect(rows.map(({ badge }) => badge)).toEqual(['OP', 'ED', 'ED'])
  })

  it('keeps a theme with no audio listed, linked and marked not playable', () => {
    const [row] = buildMusicRows({
      openings: [
        theme({ audioUrl: undefined, url: 'https://anidev.app/music/1/again' }),
      ],
      endings: [],
    })
    expect(row).toMatchObject({ href: '/music/1/again', isPlayable: false })
    expect(row?.audioUrl).toBeUndefined()
  })

  it('omits missing episodes and prefers linked artists over the title', () => {
    const [row] = buildMusicRows({
      openings: [
        theme({
          title: 'again by Nobody',
          artists: [
            { name: 'SID', imageUrl: null },
            { name: 'Yui', imageUrl: null },
          ],
        }),
      ],
      endings: [],
    })
    expect(row).toMatchObject({
      title: 'again',
      subtitle: 'SID, Yui',
      meta: 'Opening 1',
      metaLines: ['Opening 1'],
    })
  })

  it.each([
    ['eps 1-14', 'Eps 1-14'],
    ['Ep. 63', 'Eps 63'],
    [' 27-38 ', 'Eps 27-38'],
  ])('writes the range %j once as %j', (episodes, range) => {
    const [row] = buildMusicRows({
      openings: [],
      endings: [theme({ type: 'ending', order: 6, episodes })],
    })
    expect(row?.metaLines).toEqual(['Ending 6', range])
  })

  it('carries the store links', () => {
    const streams = [{ provider: 'spotify', url: 'https://open.spotify.com/x' }]
    const [row] = buildMusicRows({
      openings: [theme({ streams })],
      endings: [],
    })
    expect(row.streams).toEqual(streams)
  })
})
