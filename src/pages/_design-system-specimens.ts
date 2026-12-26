/**
 * Titles the design-system page draws its cards and rows with: the ones of
 * the board, with the artwork of their catalog ids.
 *
 * @module pages/_design-system-specimens
 */
import type { AnimeCard } from '@anime/types'
import { animeCardFixture } from '@anime/fixtures/anime-card'
import type { SearchResultRow } from '@search/mappers/search-result-row'
import type { CharacterSearchCard } from '@search/services/catalog-search'

const poster = '/media/anime/52991/poster/large'

export const animeSpecimen: AnimeCard = {
  ...animeCardFixture,
  score: 9.24,
  imageUrl: poster,
  smallImageUrl: '/media/anime/52991/poster/small',
}

export const mangaSpecimen: SearchResultRow = {
  key: 'manga-2',
  id: 'manga-2',
  type: 'manga',
  title: 'Berserk',
  meta: 'MANGA · 1989',
  status: 'Publishing',
  score: '9.46',
  imageUrl: '/media/manga/2/cover/large',
  thumb: 'book',
  isRound: false,
}

export const characterSpecimen: CharacterSearchCard = {
  malId: 11,
  name: 'Edward Elric',
  nameKanji: null,
  role: 'Main',
  imageUrl: '/media/character/11/image',
  favorites: 0,
  anime: { malId: 5114, title: 'Fullmetal Alchemist: Brotherhood' },
  animeCount: 1,
  voiceActors: [
    {
      name: 'Romi Park',
      language: 'Japanese',
      imageUrl: '/media/staff/97/image',
    },
  ],
}

export const listSpecimen: SearchResultRow = {
  key: 'anime-52991',
  id: 'anime-52991',
  type: 'anime',
  title: 'Sousou no Frieren',
  subtitle: 'Sousou no Frieren',
  meta: 'TV · FALL 2023 · 28 EP · MADHOUSE',
  status: 'Finished Airing',
  score: '9.24',
  imageUrl: poster,
  thumb: 'poster',
  href: '/anime/52991/sousou-no-frieren',
  isRound: false,
}

const song = (
  id: number,
  title: string,
  subtitle: string,
  metaLines: string[]
): SearchResultRow => ({
  key: `music-${id}`,
  id: `music-${id}`,
  type: 'music',
  title,
  subtitle,
  meta: metaLines.join(' · '),
  metaLines,
  badge: 'OP',
  imageUrl: `/media/music/${id}/cover`,
  audioUrl: `/media/music/${id}/audio`,
  thumb: 'square',
  streams: [{ provider: 'spotify', url: 'https://open.spotify.com/' }],
  isRound: false,
})

export const tileSpecimen = song(1, 'Big X', 'Kamitakada Shounen Gasshoudan', [
  'Big X',
])
export const songSpecimen = song(2, 'again', 'Yui', ['Opening 1', 'Eps 1-14'])
export const playingSpecimen = song(
  3435,
  'Hologram',
  'NICO Touches the Walls',
  ['Opening 2', 'Eps 15-26']
)
