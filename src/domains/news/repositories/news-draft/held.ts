/**
 * The machine drafts nobody will review, for the automatic run to end: those
 * the switch found held, or a round left behind.
 *
 * @module domains/news/repositories/news-draft/held
 */
import { db } from '@db/client'
import { type SQL, sql } from 'drizzle-orm'
import { dueSql } from './recheck'

/** When the newest source of a story told it, in ms; never after we read it. */
export const newsAtSql = (storyId: number | SQL) => sql`(SELECT
    (extract(epoch FROM max(least(coalesce(published_at, created_at),
      created_at))) * 1000)::float8
  FROM news_signal WHERE story_id = ${storyId})`

/**
 * Never a row a person wrote, saved, approved, asked for, published or gave
 * up. Those a reader still judges again as they are (`dueDrafts`) wait for it.
 */
export const findHeldIds = async (
  language: string,
  limit: number
): Promise<number[]> => {
  const found = await db.execute(sql`SELECT a.story_id AS id
    FROM news_article a
    WHERE a.language = ${language} AND a.status = 'draft'
      AND a.composed_by <> 'person' AND a.approved_at IS NULL
      AND a.published_at IS NULL AND a.created_at = a.updated_at
      AND NOT (${dueSql})
    ORDER BY a.created_at, a.id
    LIMIT ${limit}`)
  return found.rows.map((row) => Number(row.id))
}
