import { beforeEach, describe, expect, it, vi } from 'vitest'
import { newsSectionService } from '@news/services/news-sections'
import type { NewsBlock } from '@news/types'

const m = vi.hoisted(() => ({
  full: vi.fn(),
  cast: vi.fn(),
  staff: vi.fn(),
  music: vi.fn(),
  chain: vi.fn(),
  manga: vi.fn(),
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))
vi.mock('@anime/services/anime-full', () => ({
  animeFullService: { getAnimeFullByMalId: m.full },
}))
vi.mock('@anime/services/anime-characters', () => ({
  animeCharacterService: { getAnimeCharacters: m.cast },
}))
vi.mock('@anime/services/anime-staff', () => ({
  animeStaffService: { getAnimeStaff: m.staff },
}))
vi.mock('@anime/services/anime-music', () => ({
  animeMusicService: { getMusicPage: m.music },
}))
vi.mock('@anime/services/anime-watch-order', () => ({
  animeWatchOrderService: { getWatchOrder: m.chain },
}))
vi.mock('@manga/services/manga-detail', () => ({
  mangaDetailsService: { getMangaDetails: m.manga },
}))

const entry = { type: 'anime' as const, id: 5 }
const body = (...names: ('cast' | 'synopsis' | 'staff' | 'songs')[]) =>
  names.map((section): NewsBlock => ({ type: 'catalog', section }))
const person = (malId: number, name: string) => ({ malId, name })
const character = (malId: number, name: string, actor: string) => ({
  malId,
  name,
  role: 'Main',
  imageUrl: '/c.png',
  voiceActors: [{ language: 'Japanese', person: person(malId + 100, actor) }],
})
const read = (b: NewsBlock[], signals: unknown[] = []) =>
  newsSectionService.get(entry, b, { signals })

beforeEach(() => {
  vi.clearAllMocks()
  m.cast.mockResolvedValue({
    value: [
      character(1, 'Aoki, Ruri', 'Omigawa, Chiaki'),
      character(2, 'Kamishiro, Yuka', 'Takahashi, Minami'),
    ],
  })
  m.full.mockResolvedValue({
    value: { synopsis: 'Horns. (Source: Publisher)' },
  })
})

describe('newsSectionService', () => {
  it('reads nothing without a catalog block or an entry', async () => {
    expect(await read([{ type: 'paragraph', text: 'x' }])).toEqual({})
    expect(
      await newsSectionService.get(null, body('cast'), { signals: [] })
    ).toEqual({})
    expect(m.cast).not.toHaveBeenCalled()
  })

  it('writes names to be read, with picture and entity pages', async () => {
    const { cast } = await read(body('cast'))
    expect(cast?.rows?.[0]).toEqual({
      name: 'Ruri Aoki',
      href: '/character/1/ruri-aoki',
      image: '/c.png',
      thumb: 'portrait',
      person: { name: 'Chiaki Omigawa', href: '/staff/101/chiaki-omigawa' },
    })
    expect((await read(body('synopsis'))).synopsis).toEqual({ text: 'Horns.' })
  })

  it('lists whoever holds two roles once, with both', async () => {
    const both = person(3, 'Hanno, Hiro')
    m.staff.mockResolvedValue({
      value: [
        { person: both, positions: ['Director', 'Series Composition'] },
        { person: person(4, 'Oak, Ned'), positions: ['Character Design'] },
      ],
    })
    const { staff } = await read(body('staff'))
    expect(staff?.rows?.map(({ name, meta }) => [name, meta])).toEqual([
      ['Hiro Hanno', 'Director, Series Composition'],
      ['Ned Oak', 'Character Design'],
    ])
  })

  it('names the voice the sources name, or none among several', async () => {
    const two = character(1, 'Aoki, Ruri', 'Horie, Shun')
    two.voiceActors.push({
      language: 'Japanese',
      person: person(7, 'Kajiwara, Gakuto'),
    })
    m.cast.mockResolvedValue({ value: [two] })
    const unnamed = await read(body('cast'))
    expect(unnamed.cast?.rows?.[0]).not.toHaveProperty('person')
    const named = await read(body('cast'), [
      { labelled: true, unknown: ['cast|Ruri Aoki: Gakuto Kajiwara'] },
    ])
    expect(named.cast?.rows?.[0].person?.name).toBe('Gakuto Kajiwara')
  })

  it('drops only the person who died', async () => {
    const { cast } = await read(body('cast'), [
      { labelled: true, deceased: ['Chiaki Omigawa'] },
    ])
    expect(cast?.rows?.map((r) => r.name)).toEqual(['Yuka Kamishiro'])
  })

  it('lists nobody in an obituary', async () => {
    const found = await read(body('cast', 'synopsis'), [{ events: ['death'] }])
    expect(Object.keys(found)).toEqual(['synopsis'])
    const obituary = await newsSectionService.get(entry, body('cast'), {
      signals: [],
      isObituary: true,
    })
    expect(obituary).toEqual({})
  })

  it('leaves out a block it could not read, and an empty one', async () => {
    m.cast.mockRejectedValue(new Error('down'))
    m.staff.mockResolvedValue({ value: [] })
    expect(Object.keys(await read(body('cast', 'staff', 'synopsis')))).toEqual([
      'synopsis',
    ])
  })

  it('links a song with its cover and without a dead artist', async () => {
    m.music.mockResolvedValue({
      value: {
        list: [
          {
            id: 9,
            title: 'Spark',
            type: 'opening',
            coverUrl: '/s.png',
            artists: [{ name: 'Ami' }, { name: 'Bo' }],
          },
        ],
      },
    })
    const { songs } = await read(body('songs'), [
      { labelled: true, deceased: ['Bo'] },
    ])
    expect(songs?.rows).toEqual([
      {
        name: 'Spark',
        href: '/music/9/spark',
        image: '/s.png',
        thumb: 'square',
        meta: 'Opening · Ami',
      },
    ])
  })
})
