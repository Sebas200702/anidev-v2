/**
 * Fallback fixtures for the manga showcase entries.
 *
 * @module domains/manga/showcase/fixtures
 * @remarks Used only when the live service returns nothing or is down.
 */
import type { MangaChaptersState } from '@manga/services/manga-chapters'
import type { MangaFullDetails } from '@manga/types'

const cover = 'http://localhost:4321/media/manga/2/cover/large'

export const mangaHeroFixture: MangaFullDetails = {
  malId: 2,
  title: 'Berserk',
  titleEnglish: 'Berserk',
  titleJapanese: 'ベルセルク',
  type: 'Manga',
  status: 'Publishing',
  year: 1989,
  chapters: 380,
  volumes: 41,
  score: 9.47,
  synopsis: 'Guts, a former mercenary, hunts demons in a dark fantasy world.',
  background: '',
  serialization: 'Young Animal',
  countryOfOrigin: 'JP',
  publishedFrom: '1989-08-25',
  publishedTo: null,
  imageUrl: cover,
  smallImageUrl: cover,
  bannerImageUrl: cover,
  characters: [],
  staff: [],
  publishers: [],
  externalLinks: [],
  slug: 'berserk',
  url: 'http://localhost:4321/manga/2/berserk',
  altImageText: 'Berserk cover',
  titles: [{ title: 'Berserk', type: 'main' }],
  genres: [{ malId: 1, name: 'Action' }],
  themes: [],
  demographics: [],
  relations: [],
} as MangaFullDetails

export const mangaChapterListFixture: {
  malId: number
  state: MangaChaptersState
  language: string
} = {
  malId: 2,
  language: 'en',
  state: {
    pending: false,
    languages: [
      { language: 'en', count: 3 },
      { language: 'es-419', count: 2 },
    ],
    chapters: [3, 2, 1].map((number) => ({
      id: number,
      number,
      language: 'en',
      title: null,
      pageCount: 20,
      providers: ['mangadex'],
    })),
  },
}

export const mangaReadButtonFixture = {
  malId: 2,
  title: 'Berserk',
  chaptersHref: '/manga/2/berserk/chapters',
  state: { ...mangaChapterListFixture.state, activeLanguage: 'en' },
}
