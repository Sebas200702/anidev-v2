/**
 * Sample stories for the news playgrounds.
 *
 * @module domains/news/showcase/fixtures
 */
import { newsArticleRowFixture, newsCardFixture } from '@news/fixtures'
import type { ArticleSections } from '@news/services/news-sections'
import type { NewsStory } from '@news/services/news-pages'
import type { NewsSubjectCard } from '@news/services/news-subjects'

export const subjectFixture: NewsSubjectCard = {
  type: 'anime',
  id: 52991,
  name: 'Sousou no Frieren',
  href: '/anime/52991/sousou-no-frieren',
  coverUrl: '/media/anime/52991/poster/large',
  artUrl: '/media/anime/52991/background',
  meta: 'TV · 2023',
  company: 'Madhouse',
}

export const storyFixture: NewsStory = {
  card: newsCardFixture,
  subject: subjectFixture,
}

export const articleFixture = {
  ...newsArticleRowFixture,
  body: [
    { type: 'paragraph' as const, text: 'A third season was announced.' },
    { type: 'heading' as const, text: 'What is known' },
    { type: 'list' as const, items: ['Studio: Madhouse', 'Premiere: 2027'] },
    { type: 'paragraph' as const, text: 'No date has been given yet.' },
  ],
}

export const sectionsFixture: ArticleSections = {
  cast: {
    rows: [
      {
        name: 'Frieren',
        href: '/character/184947/frieren',
        thumb: 'portrait',
        person: {
          name: 'Atsumi Tanezaki',
          href: '/staff/34785/atsumi-tanezaki',
        },
      },
    ],
  },
}
