/**
 * @module domains/news/repositories/news-event/queries
 */
import { db } from '@db/client'
import type { Evidence } from '@news/utils/evidence'
import { sql, type SQL } from 'drizzle-orm'
import type { DecisionCounts, HistoryRow } from './types'

const HISTORY = 30
/** Decisions the summary looks back on. */
const DECISIONS = 200

const rows = async <T>(query: SQL): Promise<T[]> =>
  (await db.execute(query)).rows as T[]

export const findHistory = (articleId: number) =>
  rows<HistoryRow>(sql`SELECT kind, actor, actor_id AS "actorId",
      at::text AS at
    FROM news_article_event WHERE article_id = ${articleId}
    ORDER BY at DESC, id DESC LIMIT ${HISTORY}`)

/**
 * The pages as first read for the text the article has: a later check of it
 * does not move what a change is measured against.
 */
export const findReadPages = async (
  articleId: number
): Promise<Evidence['pages']> =>
  (
    await rows<{ page: Evidence['pages'][number] }>(sql`SELECT
        DISTINCT ON (p.page->>'url') p.page
      FROM news_article_event e, jsonb_array_elements(
        e.details->'evidence'->'pages') AS p(page)
      WHERE e.article_id = ${articleId} AND e.id > coalesce((
        SELECT max(w.id) FROM news_article_event w
        WHERE w.article_id = ${articleId}
          AND w.kind IN ('written', 'rewritten')), 0)
      ORDER BY p.page->>'url', e.id`)
  ).map(({ page }) => page)

/**
 * The last decision of a person on each article the system would have
 * published: as it was, after a change of its text, or thrown away.
 */
export const countDecisions = async (): Promise<DecisionCounts> =>
  (
    await rows<DecisionCounts>(sql`WITH recent AS (
        SELECT article_id, id, kind FROM news_article_event
        WHERE actor = 'person' AND kind IN ('published', 'discarded')
        ORDER BY at DESC, id DESC LIMIT ${DECISIONS}
      ), decided AS (
        SELECT DISTINCT ON (article_id) article_id, id, kind FROM recent
        ORDER BY article_id, id DESC
      ), judged AS (
        SELECT d.kind, EXISTS (
            SELECT 1 FROM news_article_event x
            WHERE x.article_id = d.article_id AND x.id > v.id AND x.id < d.id
              AND x.kind = 'edited' AND x.body IS NOT NULL
          ) AS edited
        FROM decided d JOIN LATERAL (
          SELECT e.id, e.details->>'would_publish' AS would
          FROM news_article_event e
          WHERE e.article_id = d.article_id AND e.id < d.id
            AND e.details ? 'would_publish'
          ORDER BY e.id DESC LIMIT 1
        ) v ON v.would = 'true'
      )
      SELECT
        count(*) FILTER (WHERE kind = 'published' AND NOT edited)::int
          AS "asIs",
        count(*) FILTER (WHERE kind = 'published' AND edited)::int AS edited,
        count(*) FILTER (WHERE kind = 'discarded')::int AS discarded
      FROM judged`)
  )[0]
