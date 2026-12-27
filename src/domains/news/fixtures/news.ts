/**
 * Sample rows of the news reads.
 *
 * @module domains/news/fixtures/news
 */
import type { NewsArticle, NewsCard } from '@news/types'

export const newsArticleRowFixture: NewsArticle = {
  id: 1,
  slug: 'frieren-season-3-announced',
  title: 'Frieren announces a third season',
  standfirst: 'The series returns.',
  language: 'en',
  type: 'announcement',
  publishedAt: '2026-12-20T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
  readMinutes: 1,
  composedBy: 'template',
  body: [{ type: 'paragraph', text: 'A third season was announced.' }],
  entities: [{ type: 'anime', id: 52991, isMain: true }],
  sources: [{ name: 'Anime Corner', url: 'https://animecorner.me/frieren' }],
}

const { body, composedBy, entities, sources, ...summary } =
  newsArticleRowFixture

export const newsCardFixture: NewsCard = {
  ...summary,
  mainEntity: { type: 'anime', id: 52991, isMain: true },
}
