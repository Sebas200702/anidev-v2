/**
 * The filter tabs of `/news`, and the one place that maps a story to a tab.
 *
 * @module domains/news/utils/news-tabs/util
 * @remarks
 * A story about a manga or a magazine is **Manga**, whatever its type.
 * Every other story goes by its type; `industry`, `interview`, `obituary` and
 * `other` share **Industry**. Each article has exactly one tab, which is also
 * the label on its card. The list query builds its filter from these
 * constants.
 */
import type { NewsEntityType, NewsStoryType } from '@news/types'

export const NEWS_TABS = [
  { id: 'all', label: 'All', types: [] },
  { id: 'announcements', label: 'Announcements', types: ['announcement'] },
  { id: 'trailers', label: 'Trailers', types: ['trailer'] },
  { id: 'dates', label: 'Release dates', types: ['date'] },
  { id: 'staff', label: 'Cast & staff', types: ['cast'] },
  { id: 'music', label: 'Music', types: ['music'] },
  { id: 'manga', label: 'Manga', types: [] },
  {
    id: 'industry',
    label: 'Industry',
    types: ['industry', 'interview', 'obituary', 'other'],
  },
] as const

export type NewsTabId = (typeof NEWS_TABS)[number]['id']

/** Main entity types that move a story to the Manga tab. */
export const MANGA_TAB_ENTITIES = ['manga', 'magazine'] as const

export const newsTabOf = (
  type: NewsStoryType,
  mainEntityType: NewsEntityType | null | undefined
): Exclude<NewsTabId, 'all'> => {
  if (
    (MANGA_TAB_ENTITIES as readonly string[]).includes(mainEntityType ?? '')
  ) {
    return 'manga'
  }
  const tab = NEWS_TABS.find((entry) =>
    (entry.types as readonly string[]).includes(type)
  )
  return tab && tab.id !== 'all' && tab.id !== 'manga' ? tab.id : 'industry'
}

export const newsTabLabel = (id: NewsTabId): string =>
  NEWS_TABS.find((tab) => tab.id === id)?.label ?? 'All'

/** @returns `undefined` for a `?tab=` that does not exist */
export const parseNewsTab = (value: string | null): NewsTabId | undefined =>
  value === null ? 'all' : NEWS_TABS.find((tab) => tab.id === value)?.id
