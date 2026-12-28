/**
 * Sample payload of the manga landing.
 *
 * @module domains/manga/fixtures/manga-landing
 */
import type { MangaLanding, RankedManga, TodayChapter } from '@manga/types'

const ranked: RankedManga = {
  malId: 2,
  title: 'Berserk',
  type: 'manga',
  status: 'finished',
  year: 1989,
  chapters: 364,
  volumes: 41,
  score: 9.46,
  imageUrl: '/media/manga/2/cover/large',
}

export const mangaLandingFixture: MangaLanding = {
  readable: [
    {
      malId: 2,
      title: 'Berserk',
      chapters: 364,
      languages: ['en'],
      imageUrl: '/media/manga/2/cover/small',
    },
  ],
  shelf: [
    {
      malId: 2,
      title: 'Berserk',
      chapterId: 41,
      chapterNumber: 1,
      imageUrl: '/media/manga/2/cover/large',
    },
  ],
  demographics: [
    { name: 'Seinen', count: 1, coverUrls: ['/media/manga/2/cover/small'] },
  ],
  types: [
    { name: 'manga', count: 1, coverUrls: ['/media/manga/2/cover/small'] },
  ],
  finished: [ranked],
  top: [ranked],
  pairs: [
    {
      mangaId: 2,
      mangaTitle: 'Berserk',
      animeId: 33,
      animeTitle: 'Berserk',
      mangaImageUrl: '/media/manga/2/cover/small',
      animeImageUrl: '/media/anime/33/poster/large',
    },
  ],
  magazines: [{ malId: 2, name: 'Young Animal', count: 1 }],
  author: 'Miura, Kentarou',
}

export const todayChaptersFixture: TodayChapter[] = [
  {
    malId: 2,
    title: 'Berserk',
    date: '2026-12-27',
    dayTotal: 1,
    chapter: 364,
    magazine: 'Young Animal',
    imageUrl: '/media/manga/2/cover/large',
  },
]
