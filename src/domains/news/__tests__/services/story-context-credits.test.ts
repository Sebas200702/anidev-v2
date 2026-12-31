import { beforeEach, describe, expect, it, vi } from 'vitest'
import { storyContext } from '@news/services/story-context'

const m = vi.hoisted(() => ({
  cast: vi.fn(),
  staff: vi.fn(),
  studio: vi.fn(),
  producers: [] as { malId: number; name: string; role: string }[],
}))
vi.mock('@producer/services/producer-studio', () => ({
  producerStudioService: { getStudioPage: m.studio },
}))
vi.mock('@anime/services/anime-full', () => ({
  animeFullService: {
    getAnimeFullByMalId: async () => ({
      value: {
        title: 'Show',
        titles: [],
        status: 'Currently Airing',
        airedFrom: null,
        episodes: 0,
        type: 'TV',
        source: 'Manga',
        synopsis: '',
        producers: m.producers,
        genres: [],
        themes: [],
        demographics: [],
        music: { openings: [], endings: [] },
        trailerYoutubeId: null,
      },
    }),
  },
}))
vi.mock('@anime/services/anime-characters', () => ({
  animeCharacterService: { getAnimeCharacters: m.cast },
}))
vi.mock('@anime/services/anime-staff', () => ({
  animeStaffService: { getAnimeStaff: m.staff },
}))
vi.mock('@anime/services/anime-source-manga', () => ({
  animeSourceMangaService: { findSourceManga: async () => null },
}))
vi.mock('@anime/services/anime-watch-order', () => ({
  animeWatchOrderService: { getWatchOrder: async () => [] },
}))
vi.mock('@manga/services/manga-page', () => ({ mangaPageService: {} }))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))

const character = (name: string, ...actors: string[]) => ({
  name,
  role: 'Main',
  voiceActors: actors.map((actor) => ({
    language: 'Japanese',
    person: { name: actor },
  })),
})
const signals = (...unknown: string[]) => [
  { facts: { labelled: true, unknown } },
]
const read = async (from: { facts: unknown }[] = []) =>
  (await storyContext({ type: 'anime', id: 1 }, from))?.cast

beforeEach(() => {
  m.staff.mockResolvedValue({ value: [] })
  m.cast.mockResolvedValue({
    value: [
      character('Asta', 'Horie, Shun', 'Kajiwara, Gakuto'),
      character('Noelle', 'Yuuki, Kana'),
    ],
  })
})

describe('catalog credits of a story', () => {
  it('gives no cast line of a character with several voices', async () => {
    expect(await read()).toEqual([
      { character: 'Noelle', actor: 'Yuuki, Kana' },
    ])
  })

  it('names the one voice the sources name', async () => {
    const cast = await read(signals('cast|Asta: Gakuto Kajiwara'))
    expect(cast?.[0]).toEqual({
      character: 'Asta',
      actor: 'Kajiwara, Gakuto',
    })
  })

  it('names none when the sources name two of them', async () => {
    const both = signals('cast|Asta: Gakuto Kajiwara', 'cast|Asta: Shun Horie')
    expect((await read(both))?.map((c) => c.character)).toEqual(['Noelle'])
  })

  it('gives every holder of a staff role, not the first', async () => {
    const person = (name: string) => ({
      person: { name },
      positions: ['Director'],
    })
    m.staff.mockResolvedValue({ value: [person('A, B'), person('C, D')] })
    const context = await storyContext({ type: 'anime', id: 1 })
    expect(context?.staff.map((s) => s.name)).toEqual(['A, B', 'C, D'])
  })

  it('leaves out a magazine that shares the studio id', async () => {
    const titled = (name: string) => ({ malId: 2, name, role: 'studio' })
    m.producers.push(titled('Young Animal'), titled('Kyoto Animation'))
    m.studio.mockResolvedValue({ value: { name: 'Kyoto Animation' } })
    const context = await storyContext({ type: 'anime', id: 1 })
    expect(context?.studios).toEqual(['Kyoto Animation'])
    m.producers.length = 0
  })
})
