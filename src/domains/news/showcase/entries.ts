/**
 * Showcase entries for the news components.
 *
 * @module domains/news/showcase/entries
 */
import type { ShowcaseEntry } from '@components/showcase'
import ArticleBody from '@news/components/article-body/article-body.astro'
import ArticleCard from '@news/components/article-card/article-card.astro'
import ArticleHero from '@news/components/article-hero/article-hero.astro'
import ArticleSources from '@news/components/article-sources/article-sources.astro'
import NewsAgo from '@news/components/news-ago/news-ago.astro'
import NewsCard from '@news/components/news-card/news-card.astro'
import NewsMeta from '@news/components/news-meta/news-meta.astro'
import {
  articleFixture,
  sectionsFixture,
  storyFixture,
  subjectFixture,
} from './fixtures'
import { newsListEntries } from './entries-list'

const owner = 'news'

export const newsShowcaseEntries: readonly ShowcaseEntry[] = [
  ...newsListEntries,
  {
    slug: 'news-card',
    title: 'NewsCard',
    owner,
    summary: 'A story as a row or a tile; a pixel drawing without an entry.',
    component: NewsCard,
    fixture: { story: storyFixture, view: 'row', isCompact: false },
    controls: [
      { name: 'story.card.title', label: 'Title', kind: 'text' },
      { name: 'view', label: 'View', kind: 'select', options: ['row', 'tile'] },
      { name: 'isCompact', label: 'Compact', kind: 'boolean' },
    ],
    stageClass: 'max-w-xl',
  },
  {
    slug: 'news-meta',
    title: 'NewsMeta',
    owner,
    summary: 'Section, date and reading time of a story.',
    component: NewsMeta,
    fixture: { card: storyFixture.card },
    controls: [{ name: 'card.readMinutes', label: 'Minutes', kind: 'number' }],
  },
  {
    slug: 'news-ago',
    title: 'NewsAgo',
    owner,
    summary: 'The time column beside a card.',
    component: NewsAgo,
    fixture: { publishedAt: storyFixture.card.publishedAt },
    controls: [{ name: 'publishedAt', label: 'Published at', kind: 'text' }],
  },
  {
    slug: 'article-hero',
    title: 'ArticleHero',
    owner,
    summary: 'Title on artwork, or the brief opening without it.',
    component: ArticleHero,
    fixture: {
      article: articleFixture,
      art: subjectFixture.artUrl,
      subjectName: subjectFixture.name,
    },
    controls: [
      { name: 'article.title', label: 'Title', kind: 'text' },
      { name: 'art', label: 'Artwork URL', kind: 'text' },
    ],
    presets: [{ label: 'brief', values: { art: '' } }],
  },
  {
    slug: 'article-body',
    title: 'ArticleBody',
    owner,
    summary: 'Typed blocks as text, with images and trailer.',
    component: ArticleBody,
    fixture: {
      body: [...articleFixture.body, { type: 'catalog', section: 'cast' }],
      images: [],
      sections: sectionsFixture,
      subjectName: subjectFixture.name,
    },
    controls: [{ name: 'body', label: 'Blocks', kind: 'json' }],
    stageClass: 'max-w-2xl',
  },
  {
    slug: 'article-card',
    title: 'ArticleCard',
    owner,
    summary: "The article's one catalog card.",
    component: ArticleCard,
    fixture: { subject: subjectFixture },
    controls: [{ name: 'subject.name', label: 'Name', kind: 'text' }],
    stageClass: 'max-w-xl',
  },
  {
    slug: 'article-sources',
    title: 'ArticleSources',
    owner,
    summary: 'Links to the original stories, web links only.',
    component: ArticleSources,
    fixture: { sources: articleFixture.sources },
    controls: [{ name: 'sources', label: 'Sources', kind: 'json' }],
  },
]
