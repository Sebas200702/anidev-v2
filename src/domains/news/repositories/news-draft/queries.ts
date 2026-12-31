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
    links: links.rows as unknown as StoryLink[],
    article: (article as ExistingArticle | undefined) ?? null,
  }
}

/**
 * Stories with a signal and no article in any language, and drafts whose facts
 * changed, to say so on them. First the ones with an event or an article, those
 * with most to tell (a full article or several outlets) before the rest, each
 * group newest first. Then those without an event that have a page to read;
 * without one they wait for their facts, unseen, as do those whose newest
 * signal is over a week old.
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
  const isReadable = sql`regexp_replace(lower(split_part(url, '/', 3)),
    '^www\\.', '') = ANY(${`{${hosts.join()}}`}::text[])`
  const hasArticle = sql`EXISTS (SELECT 1 FROM news_article a
    WHERE a.story_id = s.id)`
  const found = await db.execute(sql`SELECT s.id FROM news_story s
    JOIN (SELECT story_id, max(coalesce(published_at, created_at)) AS at,
        count(DISTINCT source_id) > 1 OR bool_or(${isReadable}) AS is_full,
        bool_or(${isReadable}) AS has_page,
        bool_or(facts->'events'->>0 IS NOT NULL) AS has_event
      FROM news_signal GROUP BY story_id) g ON g.story_id = s.id
    WHERE NOT EXISTS (SELECT 1 FROM news_article a WHERE a.story_id = s.id
        AND NOT (a.status = 'draft'
          AND EXISTS (SELECT 1 FROM jsonb_array_elements(a.doubts) d
            WHERE d->>'code' = 'read-from'
              AND d->>'detail' <> ${factsSql(sql`s.id`)})))
      AND NOT EXISTS (SELECT 1
        FROM unnest(${`{${ids.join()}}`}::int[], ${`{${marks.join()}}`}::text[])
          AS t(id, mark)
        WHERE t.id = s.id AND t.mark = ${thinMarkSql(sql`s.id`)})
      AND (g.has_event OR ${hasArticle}
        OR (g.has_page AND g.at > now() - interval '7 days'))
    ORDER BY (g.has_event OR ${hasArticle}) DESC, g.is_full DESC, g.at DESC,
      s.id DESC
    LIMIT ${limit}`)
  return found.rows.map((row) => Number(row.id))
}
