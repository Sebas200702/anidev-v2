/**
 * @module domains/news/repositories/news-draft/queries
 */
import { db } from '@db/client'
import { newsArticle } from '@db/schemas/news-article'
import { newsSignal } from '@db/schemas/news-signal'
import { newsStory } from '@db/schemas/news-story'
import { shownSql, visibleLink } from '@news/repositories/news-article'
import { and, asc, eq, sql } from 'drizzle-orm'
import type { ExistingArticle, StoryLink, StoryRecord } from './types'

export const findStory = async (
  storyId: number,
  language: string
): Promise<StoryRecord | null> => {
  const [story] = await db
    .select({ id: newsStory.id, type: newsStory.type })
    .from(newsStory)
    .where(eq(newsStory.id, storyId))
  if (!story) return null
  // First: what arrives after it makes the draft doubtful, never unseen.
  const found = await db.execute(shownSql(storyId))
  const signals = await db
    .select({
      sourceName: newsSignal.sourceName,
      title: newsSignal.title,
      facts: newsSignal.facts,
    })
    .from(newsSignal)
    .where(eq(newsSignal.storyId, storyId))
    .orderBy(sql`${newsSignal.publishedAt} NULLS LAST`, asc(newsSignal.id))
  const links = await db.execute(sql`SELECT l.entity_type AS type,
      l.entity_id AS id, l.confidence, l.is_main AS "isMain"
    FROM news_story_entity l
    WHERE l.story_id = ${storyId} AND ${visibleLink}
    ORDER BY l.is_main DESC, l.confidence DESC, l.entity_id`)
  const [article] = await db
    .select({
      id: newsArticle.id,
      status: newsArticle.status,
      composedBy: newsArticle.composedBy,
      approvedAt: sql<string | null>`${newsArticle.approvedAt}::text`,
      updatedAt: sql<string>`${newsArticle.updatedAt}::text`,
      isPlaceholder: sql<boolean>`${newsArticle.doubts} @> ${NO_FACTS}::jsonb`,
    })
    .from(newsArticle)
    .where(
      and(eq(newsArticle.storyId, storyId), eq(newsArticle.language, language))
    )
  return {
    ...story,
    shown: String(found.rows[0]?.shown),
    signals,
    links: links.rows as unknown as StoryLink[],
    article: (article as ExistingArticle | undefined) ?? null,
  }
}

const NO_FACTS = '[{"code":"no-facts"}]'

/**
 * Stories with a signal and no article in any language, newest first; and
 * those left without facts that got a signal since.
 */
export const findPendingIds = async (limit: number): Promise<number[]> => {
  const found = await db.execute(sql`SELECT s.id FROM news_story s
    WHERE EXISTS (SELECT 1 FROM news_signal g WHERE g.story_id = s.id)
      AND NOT EXISTS (SELECT 1 FROM news_article a WHERE a.story_id = s.id
        AND NOT (a.status = 'draft' AND a.approved_at IS NULL
          AND a.composed_by = 'template' AND a.doubts @> ${NO_FACTS}::jsonb
          AND EXISTS (SELECT 1 FROM news_signal n WHERE n.story_id = s.id
            AND n.created_at > a.updated_at)))
    ORDER BY s.created_at DESC, s.id DESC
    LIMIT ${limit}`)
  return found.rows.map((row) => Number(row.id))
}
