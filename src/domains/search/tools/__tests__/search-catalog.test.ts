import { beforeEach, describe, expect, it, vi } from 'vitest'
import { m } from './search-catalog-doubles'
import { ask, found, reset } from './search-catalog-support'

vi.mock('@search/services/catalog-search', async () => {
  const { m } = await import('./search-catalog-doubles')
  return { catalogSearchService: { search: m.search } }
})
vi.mock('@anime/services/anime', async () => {
  const { m } = await import('./search-catalog-doubles')
  return { animeService: { getAnimeDetails: m.anime } }
})
vi.mock('@people/services/person', async () => {
  const { m } = await import('./search-catalog-doubles')
  return { personService: { getProfile: m.person, getMusic: m.music } }
})
vi.mock('@people/services/character', () => ({ characterService: {} }))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

beforeEach(() => {
  reset()
})

describe('search_catalog', () => {
  it('asks the catalog search for one short page', async () => {
    found('anime')
    await ask('anime')
    expect(m.search).toHaveBeenCalledWith({
      q: 'bebop',
      type: 'anime',
      page: 1,
      limit: 5,
    })
  })

  it.each(['anime', 'manga'])('shapes a %s card', async (catalog) => {
    found(catalog, {
      malId: 1,
      title: 'Cowboy Bebop',
      titleEnglish: null,
      titleJapanese: 'ビバップ',
      type: 'Unknown',
      year: 0,
    })
    expect(await ask(catalog)).toEqual({
      total: 40,
      list: [
        {
          id: 1,
          name: 'Cowboy Bebop',
          alternativeName: 'ビバップ',
          type: null,
          year: null,
        },
      ],
    })
  })

  it('reads an empty alternative name as none', async () => {
    found('manga', {
      malId: 3,
      title: 'Shinen',
      titleEnglish: '',
      titleJapanese: '',
      type: 'one_shot',
      year: 1996,
    })
    expect((await ask('manga')).list[0].alternativeName).toBeNull()
  })

  const song = {
    id: 7,
    title: 'Tank!',
    type: 'opening',
    artists: [{ id: 3, name: 'Seatbelts' }, { name: 'Unknown Artist' }],
    audioUrl: 'https://x.test/a.mp3',
  }

  it('shapes a song with its artists and anime', async () => {
    found('music', { ...song, anime: { malId: 1, title: 'Cowboy Bebop' } })
    expect((await ask('music')).list).toEqual([
      {
        id: 7,
        name: 'Tank!',
        type: 'opening',
        artists: ['Seatbelts'],
        work: 'Cowboy Bebop',
      },
    ])
  })

  it('shapes a character with the work it comes from', async () => {
    found('characters', {
      malId: 1,
      name: 'Spike',
      nameKanji: 'スパイク',
      role: 'Main',
      anime: { malId: 1, title: 'Cowboy Bebop' },
      voiceActors: [{ name: 'x' }],
    })
    expect((await ask('characters')).list).toEqual([
      {
        id: 1,
        name: 'Spike',
        alternativeName: 'スパイク',
        role: 'Main',
        work: 'Cowboy Bebop',
      },
    ])
  })

  it('shapes an artist with its top song', async () => {
    found('artists', {
      id: 3,
      name: 'Seatbelts',
      topSong: { title: 'Tank!', animeTitle: 'Cowboy Bebop' },
    })
    expect((await ask('artists')).list).toEqual([
      { id: 3, name: 'Seatbelts', song: 'Tank!', work: 'Cowboy Bebop' },
    ])
  })

  it('shapes a studio', async () => {
    found('studios', {
      malId: 14,
      name: 'Sunrise',
      works: 500,
      role: 'studio',
      established: 'Sep 1972',
    })
    expect((await ask('studios')).list).toEqual([
      { id: 14, name: 'Sunrise', role: 'studio', established: 'Sep 1972' },
    ])
  })

  it('shapes a magazine', async () => {
    found('magazines', {
      malId: 83,
      name: 'Shounen Jump',
      publisher: null,
      topManga: { malId: 13, title: 'One Piece' },
    })
    expect((await ask('magazines')).list).toEqual([
      { id: 83, name: 'Shounen Jump', work: 'One Piece' },
    ])
  })
})
