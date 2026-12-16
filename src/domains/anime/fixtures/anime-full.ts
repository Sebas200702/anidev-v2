/**
 * Bootstrap fixture for the detail-page sections fed by `AnimeFullDetails`.
 *
 * @module domains/anime/fixtures/anime-full
 * @remarks
 * Typed as {@link AnimeFullDetails}, so a schema change fails the build. Used
 * by the showcase only when the service yields nothing — never by a component.
 */
import type { AnimeFullDetails } from '@anime/types'
import { buildCatalogHref } from '@utils/entity-route/catalog-href'

const themeUrl = (id: number, title: string) =>
  `https://anidev.app${buildCatalogHref('music', id, title)}`

/** Cowboy Bebop with every section the detail page renders. */
export const animeFullFixture: AnimeFullDetails = {
  malId: 1,
  title: 'Cowboy Bebop',
  titles: [
    { title: 'Cowboy Bebop', type: 'main' },
    { title: 'Cowboy Bebop', type: 'english' },
    { title: 'カウボーイビバップ', type: 'japanese' },
  ],
  year: 1998,
  score: 8.75,
  scoredBy: 1_000_000,
  popularityRank: 43,
  members: 1_900_000,
  favorites: 80_000,
  producers: [
    { name: 'Sunrise', role: 'studio', malId: 14 },
    { name: 'Bandai Visual', role: 'producer', malId: 23 },
    { name: 'Funimation', role: 'licensor', malId: 102 },
  ],
  airedFrom: '1998-04-03T00:00:00.000Z',
  airedTo: '1999-04-24T00:00:00.000Z',
  trailer: {
    youtubeId: 'OhNwckCLzis',
    embedUrl: 'https://www.youtube-nocookie.com/embed/OhNwckCLzis',
  },
  duration: '24 min per ep',
  source: 'Original',
  rank: 46,
  rating: 'R - 17+ (violence & profanity)',
  season: 'spring',
  background: 'Aired 1998.',
  status: 'Finished Airing',
  genres: [
    { name: 'Action', malId: 1 },
    { name: 'Award Winning', malId: 46 },
    { name: 'Sci-Fi', malId: 24 },
  ],
  themes: [
    { name: 'Adult Cast', malId: 50 },
    { name: 'Space', malId: 29 },
  ],
  demographics: [],
  synopsis:
    'Crime is timeless. By the year 2071, humanity has expanded across the galaxy, filling the surface of other planets with settlements like those on Earth. The Inter Solar System Police attempts to keep peace, but criminals abound — so bounty hunters, known as "Cowboys", fill the gap. Spike Spiegel and Jet Black pursue them aboard the Bebop.',
  media: [],
  relations: [
    {
      relation: 'Side Story',
      entry: [
        {
          relatedId: 5,
          title: 'Cowboy Bebop: Tengoku no Tobira',
          url: 'https://anidev.app/anime/5/cowboy-bebop-tengoku-no-tobira',
        },
      ],
    },
    {
      relation: 'Summary',
      entry: [
        {
          relatedId: 4037,
          title: 'Cowboy Bebop: Yose Atsume Blues',
          url: 'https://anidev.app/anime/4037/cowboy-bebop-yose-atsume-blues',
        },
      ],
    },
  ],
  type: 'TV',
  episodes: 26,
  music: {
    openings: [
      {
        order: 1,
        title: '"Tank!" by The Seatbelts',
        type: 'opening',
        episodes: '1-25',
        url: themeUrl(1, '"Tank!" by The Seatbelts'),
        artists: [],
        streams: [],
        audioUrl: '/media/music/1/audio',
        coverUrl: '/media/music/1/cover?w=160',
      },
    ],
    endings: [
      {
        order: 1,
        title: '"The Real Folk Blues" by The Seatbelts feat. Mai Yamane',
        type: 'ending',
        episodes: '1-12, 14-25',
        url: themeUrl(
          2,
          '"The Real Folk Blues" by The Seatbelts feat. Mai Yamane'
        ),
        artists: [],
        streams: [],
        audioUrl: '/media/music/2/audio',
        coverUrl: '/media/music/2/cover?w=160',
      },
      {
        order: 2,
        title: '"Blue" by The Seatbelts feat. Mai Yamane',
        type: 'ending',
        episodes: '26',
        url: themeUrl(3, '"Blue" by The Seatbelts feat. Mai Yamane'),
        artists: [],
        streams: [],
        audioUrl: '/media/music/3/audio',
        coverUrl: '/media/music/3/cover?w=160',
      },
    ],
  },
  externalIds: [{ id: 1, source: 'anilist' }],
}
