/**
 * @module domains/news/repositories/news-draft/queries
 */
import { db } from '@db/client'
import { newsArticle } from '@db/schemas/news-article'
import { newsSignal } from '@db/schemas/news-signal'
import { newsStory } from '@db/schemas/news-story'
import {
  factsSql,
  shownSql,
  visibleLink,
} from '@news/repositories/news-article'
import { thinMarkSql } from './recheck'
import { and, asc, eq, sql } from 'drizzle-orm'
import { newsAtSql } from './held'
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
  const read = await db.execute(sql`SELECT ${factsSql(storyId)} AS facts`)
  const signals = await db
    .select({
      sourceName: newsSignal.sourceName,
      title: newsSignal.title,
      facts: newsSignal.facts,
      url: newsSignal.url,
      publishedAt: newsSignal.publishedAt,
    })
    .from(newsSignal)
    .where(eq(newsSignal.storyId, storyId))
    .orderBy(sql`${newsSignal.publishedAt} NULLS LAST`, asc(newsSignal.id))
  const at = await db.execute(sql`SELECT ${newsAtSql(storyId)} AS at`)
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
      isTouched: sql<boolean>`${newsArticle.createdAt} <> ${newsArticle.updatedAt}`,
      isStale: sql<boolean>`${newsArticle.doubts} @> ${FACTS_CHANGED}::jsonb`,
      mark: sql<ExistingArticle['mark']>`jsonb_path_query_first(
        ${newsArticle.doubts}, '$[*] ? (@.code == "read-from")')`,
    })
    .from(newsArticle)
    .where(
      and(eq(newsArticle.storyId, storyId), eq(newsArticle.language, language))
    )
  return {
    ...story,
    shown: String(found.rows[0]?.shown),
    facts: String(read.rows[0]?.facts),
    signals,
    newsAtMs: at.rows[0]?.at as number | null,
    links: links.rows as unknown as StoryLink[],
    article: (article as ExistingArticle | undefined) ?? null,
  }
}

const NO_FACTS = '[{"code":"no-facts"}]'
const FACTS_CHANGED = '[{"code":"facts-changed"}]'

/**
 * Stories with a signal and no article in any language; those left without
 * facts that got a signal since; and drafts whose facts changed, those a run left
 * outdated included. First the ones
 * with most to tell, a full article or several outlets, each group newest first.
 * A story without an event and without a draft waits for its facts, unseen.
 *
 * @param skipped - Left out while they keep this mark
 */
export const findPendingIds = async (
  limit: number,
  hosts: readonly string[],
  skipped: readonly { id: number; mark: string }[] = []
): Promise<number[]> => {
  const [ids, marks] = [
    skipped.map(({ id }) => id),
    skipped.map(({ mark }) => mark),
  ]
  const found = await db.execute(sql`SELECT s.id FROM news_story s
    JOIN (SELECT story_id, max(coalesce(published_at, created_at)) AS at,
        count(DISTINCT source_id) > 1 OR bool_or(regexp_replace(
          lower(split_part(url, '/', 3)), '^www\\.', '')
          = ANY(${`{${hosts.join()}}`}::text[])) AS is_full,
        bool_or(facts->'events'->>0 IS NOT NULL) AS has_event
      FROM news_signal GROUP BY story_id) g ON g.story_id = s.id
    WHERE NOT EXISTS (SELECT 1 FROM news_article a WHERE a.story_id = s.id
        AND NOT (a.status = 'draft' AND (
          (a.approved_at IS NULL AND a.composed_by = 'template'
            AND a.created_at = a.updated_at AND a.doubts @> ${NO_FACTS}::jsonb
            AND EXISTS (SELECT 1 FROM news_signal n WHERE n.story_id = s.id
              AND n.created_at > a.updated_at))
          OR (a.approved_at IS NULL AND a.composed_by <> 'person'
            AND a.created_at = a.updated_at
            AND a.doubts @> ${FACTS_CHANGED}::jsonb)
          OR EXISTS (SELECT 1 FROM jsonb_array_elements(a.doubts) d
            WHERE d->>'code' = 'read-from'
              AND d->>'detail' <> ${factsSql(sql`s.id`)}))))
      AND NOT EXISTS (SELECT 1
        FROM unnest(${`{${ids.join()}}`}::int[], ${`{${marks.join()}}`}::text[])
          AS t(id, mark)
        WHERE t.id = s.id AND t.mark = ${thinMarkSql(sql`s.id`)})
      AND (g.has_event
        OR EXISTS (SELECT 1 FROM news_article a WHERE a.story_id = s.id))
    ORDER BY g.is_full DESC, g.at DESC, s.id DESC
    LIMIT ${limit}`)
  return found.rows.map((row) => Number(row.id))
}
