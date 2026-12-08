/**
 * Realistic payloads that satisfy the anime response schemas.
 *
 * @module domains/anime/__tests__/fixtures/anime-response-fixtures
 */

export const animeFullFixture = {
  malId: 1,
  title: 'Cowboy Bebop',
  titles: [
    { title: 'Cowboy Bebop', type: 'main' },
    { title: 'Cowboy Bebop', type: 'english' },
  ],
  year: 1998,
  score: 8.75,
  scoredBy: 1_000_000,
  popularityRank: 43,
  members: 1_900_000,
  favorites: 80_000,
  producers: [{ name: 'Sunrise', role: 'studio', malId: 14 }],
  airedFrom: '1998-04-03T00:00:00.000Z',
  airedTo: '1999-04-24T00:00:00.000Z',
  duration: '24 min per ep',
  source: 'Original',
  rank: 46,
  rating: 'R - 17+ (violence & profanity)',
  season: 'spring',
  background: 'Aired 1998.',
  status: 'Finished Airing',
  genres: [{ name: 'Action', malId: 1 }],
  themes: [{ name: 'Space', malId: 29 }],
  demographics: [{ name: 'Seinen', malId: 42 }],
  synopsis: 'Bounty hunters in space.',
  media: [
    { mediaType: 'trailer', src: 'https://example.com/t.mp4', size: 'l' },
  ],
  relations: [
    {
      relation: 'Sequel',
      entry: [
        {
          relatedId: 5,
          title: 'Cowboy Bebop: The Movie',
          url: 'https://myanimelist.net/anime/5',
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
        title: 'Tank!',
        type: 'opening',
        episodes: '1-25',
        url: 'https://example.com/op1',
        artists: [{ name: 'The Seatbelts', imageUrl: null }],
        streams: [{ provider: 'spotify', url: 'https://open.spotify.com/x' }],
        audioUrl: '/media/music/1/audio',
        coverUrl: '/media/music/1/cover?w=112',
      },
    ],
    endings: [],
  },
  externalIds: [{ id: 'abc', source: 'anilist' }],
}

export const animeDetailsFixture = {
  malId: 1,
  title: 'Cowboy Bebop',
  year: 1998,
  status: 'Finished Airing',
  genres: ['Action'],
  themes: ['Space'],
  synopsis: 'Bounty hunters in space.',
  demographics: ['Seinen'],
  trailerUrl: 'https://youtube.com/watch?v=1',
  imageUrl: '/media/anime/1/cover/large',
  smallImageUrl: '/media/anime/1/cover/small',
  bannerImageUrl: 'https://cdn.example.com/banner.webp',
  url: 'https://myanimelist.net/anime/1',
  slug: 'cowboy-bebop',
  shareText: 'Watch Cowboy Bebop',
  watchUrl: '/anime/1/cowboy-bebop',
  altImageText: 'Cowboy Bebop cover',
}

export const animePersonFixture = {
  malId: 10,
  url: 'https://myanimelist.net/people/10',
  name: 'Koichi Yamadera',
  imageUrl: '/media/people/10/large',
}

export const animeCharacterFixture = {
  malId: 1,
  url: 'https://myanimelist.net/character/1',
  name: 'Spike Spiegel',
  role: 'Main',
  imageUrl: '/media/characters/1/large',
  about: 'Bounty hunter.',
  voiceActors: [{ person: animePersonFixture, language: 'Japanese' }],
}

export const animeStaffFixture = {
  person: animePersonFixture,
  positions: ['Director', 'Script'],
}
