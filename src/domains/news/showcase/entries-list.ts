/**
 * Showcase entries of the landing and home components.
 *
 * @module domains/news/showcase/entries-list
 */
import type { ShowcaseEntry } from '@components/showcase'
import NewsDay from '@news/components/news-day/news-day.astro'
import NewsEmpty from '@news/components/news-empty/news-empty.astro'
import NewsHeader from '@news/components/news-header/news-header.astro'
import NewsLatest from '@news/components/news-latest/news-latest.astro'
import NewsPagination from '@news/components/news-pagination/news-pagination.astro'
import NewsTabs from '@news/components/news-tabs/news-tabs.astro'
import { NEWS_TABS } from '@news/utils/news-tabs'
import { storyFixture } from './fixtures'

const owner = 'news'
const tabs = NEWS_TABS.map((tab) => tab.id)

export const newsListEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'news-header',
    title: 'NewsHeader',
    owner,
    summary: 'Title, date and lead story of the landing.',
    component: NewsHeader,
    fixture: { today: '2026-12-26', lead: storyFixture },
    controls: [{ name: 'today', label: 'Today', kind: 'text' }],
  },
  {
    slug: 'news-tabs',
    title: 'NewsTabs',
    owner,
    summary: 'Section filter as plain links.',
    component: NewsTabs,
    fixture: { current: 'all' },
    controls: [
      { name: 'current', label: 'Current', kind: 'select', options: tabs },
    ],
  },
  {
    slug: 'news-day',
    title: 'NewsDay',
    owner,
    summary: 'The stories of one day.',
    component: NewsDay,
    fixture: { day: '2026-12-20', items: [storyFixture] },
    controls: [{ name: 'day', label: 'Day', kind: 'text' }],
  },
  {
    slug: 'news-pagination',
    title: 'NewsPagination',
    owner,
    summary: 'Page links of one section.',
    component: NewsPagination,
    fixture: { tab: 'all', page: 2, pageCount: 8 },
    controls: [
      { name: 'page', label: 'Page', kind: 'number' },
      { name: 'pageCount', label: 'Pages', kind: 'number' },
    ],
  },
  {
    slug: 'news-empty',
    title: 'NewsEmpty',
    owner,
    summary: 'A section without stories.',
    component: NewsEmpty,
    fixture: { isFiltered: true },
    controls: [{ name: 'isFiltered', label: 'Filtered', kind: 'boolean' }],
  },
  {
    slug: 'news-latest',
    title: 'NewsLatest',
    owner,
    summary: 'Latest news on the home page; nothing without stories.',
    component: NewsLatest,
    fixture: { stories: Promise.resolve([storyFixture]) },
    controls: [],
  },
]
