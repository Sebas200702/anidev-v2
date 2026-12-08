/**
 * Realistic payloads that satisfy the manga response schemas.
 *
 * @module domains/manga/__tests__/fixtures/manga-response-fixtures
 */

export const mangaCardFixture = {
  malId: 1,
  title: 'Monster',
  type: 'manga',
  year: 1997,
  status: 'Finished',
  score: 9,
  chapters: 162,
  imageUrl: 'http://localhost:4321/media/manga/1/cover/large',
  smallImageUrl: 'http://localhost:4321/media/manga/1/cover/small',
  altImageText: 'Monster',
}

export const mangaDetailsFixture = {
  malId: 1,
  title: 'Monster',
  titleEnglish: 'Monster',
  titleJapanese: 'モンスター',
  type: 'manga',
  status: 'Finished',
  year: 1997,
  chapters: 162,
  volumes: 18,
  score: 9.15,
  synopsis: 'A surgeon hunts a former patient.',
  background: 'Serialized in Big Comic Original.',
  serialization: 'Big Comic Original',
  countryOfOrigin: 'JP',
  publishedFrom: '1994-12-05',
  publishedTo: '2001-12-20',
  genres: ['Drama'],
  themes: ['Psychological'],
  demographics: ['Seinen'],
  imageUrl: '/media/manga/1/cover/large',
  smallImageUrl: '/media/manga/1/cover/small',
  bannerImageUrl: '/media/manga/1/banner/large',
  characters: [
    {
      characterId: 10,
      name: 'Kenzo Tenma',
      role: 'Main',
      imageUrl: '/media/characters/10/large',
      voiceActors: [
        {
          staffId: 20,
          name: 'Hidenobu Kiuchi',
          language: 'Japanese',
          imageUrl: '/media/people/20/large',
        },
      ],
    },
  ],
  staff: [
    {
      staffId: 30,
      name: 'Naoki Urasawa',
      role: 'Story & Art',
      imageUrl: '/media/people/30/large',
    },
  ],
  publishers: [{ producerId: 40, name: 'Shogakukan', role: 'Publisher' }],
  related: [{ mangaId: 2, title: 'Pluto', relationType: 'Other' }],
  externalLinks: [
    {
      site: 'Wikipedia',
      url: 'https://en.wikipedia.org/wiki/Monster',
      type: null,
    },
  ],
  slug: 'monster',
  url: 'https://myanimelist.net/manga/1',
  altImageText: 'Monster cover',
}
