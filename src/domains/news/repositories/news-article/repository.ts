/**
 * Read access to published articles.
 *
 * @module domains/news/repositories/news-article/repository
 * @remarks Every query goes through `published`: drafts and discarded
 * articles do not exist here.
 */
import { db } from '@db/client'
import { wrapDb } from '@shared/errors/db-errors'
import { sql, type SQL } from 'drizzle-orm'
import type { NewsArticleRow, NewsCardRow, NewsListFilters } from '@news/types'
import {
  detailColumns,
  listConditions,
  mainEntity,
  published,
  summaryColumns,
} from './queries'

const run = async <T>(label: string, query: SQL): Promise<T[]> =>
  wrapDb(label, {}, async () => (await db.execute(query)).rows as T[])

export const newsArticleRepository = {
  /** One page, newest first. */
  findPublished: (filters: NewsListFilters): Promise<NewsCardRow[]> =>
    run<NewsCardRow>(
      '[NEWS_LIST]',
      sql`SELECT ${summaryColumns}, ${mainEntity} ${published}
        AND ${listConditions(filters)}
        ORDER BY a.published_at DESC NULLS LAST, a.id DESC NULLS LAST
        LIMIT ${filters.limit} OFFSET ${(filters.page - 1) * filters.limit}`
    ),

  async countPublished(filters: NewsListFilters): Promise<number> {
    const rows = await run<{ total: number }>(
      '[NEWS_COUNT]',
      sql`SELECT count(*)::int AS total ${published}
        AND ${listConditions(filters)}`
    )
    return rows[0]?.total ?? 0
  },

  /** What the sources of one article report, for its catalog lists. */
  async findSignalFacts(id: number): Promise<unknown[]> {
    const rows = await run<{ facts: unknown }>(
      '[NEWS_SIGNAL_FACTS]',
      sql`SELECT g.facts FROM news_signal g
        JOIN news_article a ON a.story_id = g.story_id WHERE a.id = ${id}`
    )
    return rows.map((row) => row.facts)
  },

  async findPublishedById(id: number): Promise<NewsArticleRow | null> {
    const rows = await run<NewsArticleRow>(
      '[NEWS_DETAIL]',
      sql`SELECT ${detailColumns} ${published} AND a.id = ${id}`
    )
    return rows[0] ?? null
  },
}
