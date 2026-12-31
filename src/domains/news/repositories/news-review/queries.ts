/**
 * @module domains/news/repositories/news-review/queries
 */
import { db } from '@db/client'
import {
  adultLinkSql,
  shownSql,
  visibleLink,
} from '@news/repositories/news-article'
import { sql, type SQL } from 'drizzle-orm'
import type {
  PublishedArticle,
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
      a.check_flags AS "checkFlags", a.doubts, a.published_at::text AS "publishedAt",
      a.approved_at::text AS "approvedAt", a.created_at::text AS "createdAt", a.updated_at::text AS "updatedAt",
      md5(a.doubts::text || a.check_flags::text) AS marked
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

export const findShown = async (storyId: number): Promise<string> =>
  (await rows<{ shown: string }>(shownSql(storyId)))[0]?.shown ?? ''

export const findSignals = (storyId: number) =>
  rows<ReviewSignal>(sql`SELECT source_name AS "sourceName", url, title, facts
    FROM news_signal WHERE story_id = ${storyId}
    ORDER BY published_at NULLS LAST, id`)

export const findAdultLink = async (storyId: number): Promise<boolean> =>
  (await rows(adultLinkSql(storyId))).length > 0

/** A draft left without facts: kept apart. */
const THIN = sql`doubts @> '[{"code":"no-facts"}]'::jsonb`
/** Something in it is still to be looked at. */
const HAS_DOUBT = sql`EXISTS (SELECT 1 FROM jsonb_array_elements(doubts) d
  WHERE d->>'code' NOT IN ('auto-off', 'daily-limit', 'checked', 'read-from'))`

const draftIds = async (where: SQL, limit: number): Promise<number[]> =>
  (
    await rows<{ id: number }>(sql`SELECT id FROM news_article
      WHERE status = 'draft' AND ${where}
      ORDER BY ${HAS_DOUBT}, created_at DESC, id DESC LIMIT ${limit}`)
  ).map((row) => row.id)

export const findDraftIds = (limit: number) =>
  draftIds(sql`NOT (${THIN})`, limit)

export const findThinIds = (limit: number) => draftIds(THIN, limit)

export const findPublished = (limit: number) =>
  rows<PublishedArticle>(sql`SELECT id, slug, title,
      updated_at::text AS version, published_at::text AS "publishedAt",
      approved_via AS "approvedVia"
    FROM news_article WHERE status = 'published'
    ORDER BY published_at DESC, id DESC
    LIMIT ${limit}`)
