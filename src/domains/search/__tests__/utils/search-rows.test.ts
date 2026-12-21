/**
 * Unit tests for the quick-search row mapping of media catalogs and links.
 *
 * @module domains/search/__tests__/utils/search-rows
 */
import { describe, expect, it } from 'vitest'
import {
  buildFullSearchHref,
  getMinQueryLength,
  toQuickRows,
} from '@search/utils/search-rows'

describe('toQuickRows — media catalogs', () => {
  it('maps anime to a poster row with status, facts and score', () => {
    const rows = toQuickRows('anime', [
      {
        malId: 52991,
        title: "Frieren: Beyond Journey's End",
        type: 'TV',
        year: 2023,
        status: 'Finished Airing',
        score: 9.24,
        smallImageUrl: '/media/s.jpg',
        imageUrl: '/media/l.jpg',
      },
    ])
    expect(rows).toEqual([
      {
        id: 'anime-52991',
        type: 'anime',
        title: "Frieren: Beyond Journey's End",
        meta: 'TV · 2023',
        status: 'Finished Airing',
        score: '9.24',
        imageUrl: '/media/s.jpg',
        thumb: 'poster',
        href: '/anime/52991/frieren-beyond-journeys-end',
      },
    ])
  })

  it('omits an unknown year, status and score', () => {
    const [row] = toQuickRows('anime', [
      { malId: 1, title: 'X', type: 'OVA', year: 0, score: null, status: '' },
    ])
    expect(row.meta).toBe('OVA')
    expect(row.status).toBeUndefined()
    expect(row.score).toBeUndefined()
    expect(row.imageUrl).toBeUndefined()
  })

  it('maps manga to a book row with chapters, sent to its page', () => {
    const [row] = toQuickRows('manga', [
      {
        malId: 126287,
        title: 'Sousou no Frieren',
        type: 'manga',
        year: 2020,
        status: 'on_hiatus',
        chapters: 147,
        score: 8.87,
        smallImageUrl: '/m.jpg',
      },
    ])
    expect(row).toMatchObject({
      thumb: 'book',
      meta: 'MANGA · 2020 · 147 CH',
      status: 'on_hiatus',
      href: '/manga/126287/sousou-no-frieren',
    })
  })

  it('reads light_novel as LIGHT NOVEL', () => {
    const [row] = toQuickRows('manga', [
      { malId: 1, title: 'Zensou', type: 'light_novel', year: 2024 },
    ])
    expect(row.meta).toBe('LIGHT NOVEL · 2024')
  })

  it('maps music to a square row with badge, artists, anime, audio and stores', () => {
    const [row] = toQuickRows('music', [
      {
        id: 12476,
        title: 'Yuusha',
        typeCode: 'OP',
        artists: [{ name: 'YOASOBI' }],
        coverUrl: '/media/music/12476/cover',
        audioUrl: '/media/music/12476/audio',
        streams: [{ provider: 'spotify', url: 'https://open.spotify.com/x' }],
        anime: { malId: 52991, title: 'Sousou no Frieren' },
      },
    ])
    expect(row).toMatchObject({
      id: 'music-12476',
      thumb: 'square',
      badge: 'OP',
      subtitle: 'YOASOBI',
      meta: 'Sousou no Frieren',
      imageUrl: '/media/music/12476/cover',
      audioUrl: '/media/music/12476/audio',
      streams: [{ provider: 'spotify', url: 'https://open.spotify.com/x' }],
      href: '/music/12476/yuusha',
    })
  })

  it('keeps a music row without anime, cover or stores, linked to its page', () => {
    const [row] = toQuickRows('music', [
      { id: 7, title: 'Tank!', typeCode: 'UNK', artists: [] },
    ])
    expect(row.badge).toBeUndefined()
    expect(row.streams).toEqual([])
    expect(row.href).toBe('/music/7/tank')
  })
})

describe('buildFullSearchHref', () => {
  it('encodes the query for the legacy redirect', () => {
    expect(buildFullSearchHref('cowboy bebop', 'anime')).toBe(
      '/search?q=cowboy+bebop&type=anime'
    )
  })

  it('drops an empty query', () => {
    expect(buildFullSearchHref('  ', 'music')).toBe('/search?type=music')
  })

  it('sends every catalog to its own search page', () => {
    expect(buildFullSearchHref('madhouse', 'studios')).toBe(
      '/search?q=madhouse&type=studios'
    )
  })
})

describe('getMinQueryLength', () => {
  it('needs 3 characters for every type', () => {
    expect(getMinQueryLength('characters')).toBe(3)
    expect(getMinQueryLength('anime')).toBe(3)
  })
})
