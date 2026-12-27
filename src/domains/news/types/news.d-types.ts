/**
 * Types of the news section, derived from its schemas.
 *
 * @module domains/news/types/news
 */
import type { z } from 'zod'
import type {
  newsArticleSchema,
  newsBlockSchema,
  newsCardSchema,
  newsCheckFlagSchema,
  newsEntitySchema,
  newsFactsSchema,
  newsListFiltersSchema,
  newsSourceSchema,
} from '@news/schemas'

export type NewsStoryType = NewsCard['type']
export type NewsBlock = z.infer<typeof newsBlockSchema>
export type NewsFacts = z.infer<typeof newsFactsSchema>
export type NewsEntity = z.infer<typeof newsEntitySchema>
export type NewsEntityType = NewsEntity['type']
export type NewsCheckFlag = z.infer<typeof newsCheckFlagSchema>
export type NewsSource = z.infer<typeof newsSourceSchema>
export type NewsCard = z.infer<typeof newsCardSchema>
export type NewsArticle = z.infer<typeof newsArticleSchema>
export type NewsListFilters = z.infer<typeof newsListFiltersSchema>
export type NewsListQuery = z.input<typeof newsListFiltersSchema>

export type NewsCardRow = NewsCard

/** `body` is stored JSON, not yet validated. */
export type NewsArticleRow = Omit<NewsArticle, 'body'> & { body: unknown }

export interface NewsList {
  items: NewsCard[]
  total: number
}

/** An article the composer is about to store. */
export interface NewsDraft {
  title: string
  standfirst: string
  body: NewsBlock[]
  composedBy: 'model' | 'template'
  modelName: string | null
  checkFlags: NewsCheckFlag[]
}
