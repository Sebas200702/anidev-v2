/**
 * @module domains/news/repositories/news-review/queries
 */
import { db } from '@db/client'
import { visibleLink } from '@news/repositories/news-article'
import { LINK_MIN_CONFIDENCE } from '@news/utils/news-links'
import { sql, type SQL } from 'drizzle-orm'
import type {
  QueueArticle,
  QueueStory,
  ReviewArticle,
  ReviewLink,
  ReviewSignal,
} from './types'

const rows = async <T>(query: SQL): Promise<T[]> =>
  (await db.execute(query)).rows as T[]

export const findArticle = async (id: number): Promise<ReviewArticle | null> =>
  (
    await rows<ReviewArticle>(sql`SELECT a.id, a.story_id AS "storyId",
      s.type, a.language, a.status, a.composed_by AS "composedBy",
      a.model_name AS "modelName", a.slug, a.title, a.standfirst, a.body,
      a.check_flags AS "checkFlags", a.published_at::text AS "publishedAt",
      a.approved_at::text AS "approvedAt", a.updated_at::text AS "updatedAt"
    FROM news_article a JOIN news_story s ON s.id = a.story_id
    WHERE a.id = ${id}`)
  )[0] ?? null

/** Every catalog entry the story may link, doubtful ones included. */
export const findLinks = (storyId: number) =>
  rows<ReviewLink>(sql`SELECT l.entity_type AS type, l.entity_id AS id,
      l.confidence, l.is_main AS "isMain"
    FROM news_story_entity l
    WHERE l.story_id = ${storyId} AND ${visibleLink}
    ORDER BY l.is_main DESC, l.confidence DESC, l.entity_type, l.entity_id
    LIMIT 12`)

export const findSignals = (storyId: number) =>
  rows<ReviewSignal>(sql`SELECT source_name AS "sourceName", url, title, facts
    FROM news_signal WHERE story_id = ${storyId}
    ORDER BY published_at NULLS LAST, id`)

export const findAdultLink = async (storyId: number): Promise<boolean> => {
  const found = await rows(sql`SELECT 1 FROM news_story_entity l
    WHERE l.story_id = ${storyId}
      AND (l.is_main OR l.confidence >= ${sql.raw(`${LINK_MIN_CONFIDENCE}::real`)})
      AND CASE l.entity_type
        WHEN 'anime' THEN EXISTS (SELECT 1 FROM anime e
          WHERE e.mal_id = l.entity_id AND e.is_adult)
        WHEN 'manga' THEN EXISTS (SELECT 1 FROM manga e
          WHERE e.mal_id = l.entity_id AND e.is_adult)
        WHEN 'character' THEN EXISTS (SELECT 1 FROM "character" e
          WHERE e.mal_id = l.entity_id AND NOT e.is_safe)
        WHEN 'music' THEN EXISTS (SELECT 1 FROM music e
          WHERE e.id = l.entity_id AND NOT e.is_safe)
        ELSE false
      END
    LIMIT 1`)
  return found.length > 0
}

const sources = sql`(SELECT coalesce(json_agg(DISTINCT g.source_name), '[]')
  FROM news_signal g WHERE g.story_id = s.id) AS sources`

/** Newest changes first, so a long list of one status never hides another. */
export const findQueueArticles = (status: string, limit: number) =>
  rows<QueueArticle>(sql`SELECT a.id, a.status, a.title, s.type,
      a.composed_by AS "composedBy", a.model_name AS "modelName",
      jsonb_array_length(a.check_flags) AS warnings, ${sources},
      a.created_at::text AS "createdAt"
    FROM news_article a JOIN news_story s ON s.id = a.story_id
    WHERE a.status = ${status}
    ORDER BY a.updated_at DESC, a.id DESC
    LIMIT ${limit}`)

export const findWaitingStories = (limit: number) =>
  rows<QueueStory>(sql`SELECT s.id, s.type, ${sources},
      (SELECT g.title FROM news_signal g WHERE g.story_id = s.id
        ORDER BY g.published_at NULLS LAST, g.id LIMIT 1) AS headline,
      s.created_at::text AS "createdAt"
    FROM news_story s
    WHERE EXISTS (SELECT 1 FROM news_signal g WHERE g.story_id = s.id)
      AND NOT EXISTS (SELECT 1 FROM news_article a WHERE a.story_id = s.id)
    ORDER BY s.created_at DESC, s.id DESC
    LIMIT ${limit}`)
