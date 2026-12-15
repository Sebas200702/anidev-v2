/**
 * A song with two versions, a store link, its anime's themes and the
 * artist's songs, shared by the song details mapper tests.
 *
 * @module domains/music/__tests__/mappers/song-details-fixture
 */
const resolution = (label: string) => ({
  resolution: label,
  audioUrl: '/a',
  videoUrl: '/v',
  songId: 1,
})

export const songInput = {
  musicId: 11,
  details: {
    title: 'Anytime Anywhere',
    typeCode: 'ED' as const,
    artist: [{ id: 4, name: 'milet', malId: 9 }],
    versions: [
      {
        musicId: 11,
        version: 1,
        versionId: 1,
        resolutions: [resolution('720p'), resolution('1080p')],
      },
      {
        musicId: 11,
        version: 2,
        versionId: 2,
        resolutions: [resolution('720')],
      },
    ],
    streams: [
      {
        provider: 'spotify',
        url: 'https://s',
        externalId: null,
        country: null,
      },
    ],
  },
  anime: { malId: 52991, title: 'Sousou no Frieren', href: '/anime/52991' },
  artistHref: '/artist/4/milet',
  themes: [
    {
      id: 10,
      title: 'Yuusha',
      type: 'OP',
      sequence: 1,
      episodes: null,
      artists: [{ name: 'YOASOBI', malId: null }],
      streams: [],
    },
    {
      id: 11,
      title: 'Anytime Anywhere',
      type: 'ED',
      sequence: 1,
      episodes: '2-28',
      artists: [{ name: 'milet', malId: null }],
      streams: [],
    },
  ],
  artistSongs: [
    { id: 11, title: 'Anytime Anywhere', coverUrl: null },
    { id: 20, title: 'Flare', coverUrl: '/c20' },
  ],
  coverFor: (id: number) => `/cover/${id}`,
  artist: {
    id: 4,
    name: 'milet',
    malId: 9,
    imageUrl: '/milet.jpg',
    backdropUrl: null,
    birthday: null,
    bio: 'Singer-songwriter.',
    info: [],
    links: [],
    themes: 13,
    openings: 4,
    endings: 9,
    anime: 11,
    years: [],
    undatedThemes: 0,
  },
}
