/**
 * The held drafts that may be judged again, and their decision. Also what the
 * queue needs to look past a story with nothing to write from.
 *
 * @module domains/news/repositories/news-draft/recheck
 */
import { db } from '@db/client'
import { newsArticle } from '@db/schemas/news-article'
import { factsSql } from '@news/repositories/news-article'
import { and, eq, isNull, type SQL, sql } from 'drizzle-orm'
import { lockStory, settle } from './settle'
import type { Decide, DueDraft, GateOptions, SavedDraft } from './types'

/** Notes that hold nothing. */
const NOTES = sql`('read-from', 'cut')`
/** Holds that pass by themselves. */
const PASSING = sql`('no-reading', 'daily-limit')`

/** Of an article `a`: a reader may still judge it again as it is. */
export const dueSql = sql`a.composed_by = 'model'
      AND a.created_at > now() - interval '3 days'
      AND EXISTS (SELECT 1 FROM jsonb_array_elements(a.doubts) d
        WHERE d->>'code' = 'read-from'
          AND d->>'detail' = ${factsSql(sql`a.story_id`)}
          AND d->>'shown' IS NOT NULL)
      AND EXISTS (SELECT 1 FROM jsonb_array_elements(a.doubts) d
        WHERE d->>'code' IN ${PASSING})
      AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(a.doubts) d
        WHERE d->>'code' NOT IN ${NOTES} AND d->>'code' NOT IN ${PASSING})`

/**
 * Untouched model drafts of the last 3 days, held by nothing but what passes,
 * and written from today's facts. Oldest first.
 */
export const findDueDrafts = async (
  language: string,
  storyId?: number
): Promise<DueDraft[]> => {
  const only = storyId ? sql`AND a.story_id = ${storyId}` : sql``
  const found = await db.execute(sql`SELECT a.id, a.story_id AS "storyId",
      a.slug, a.title, a.standfirst, a.body, a.model_name AS "modelName",
      a.check_flags AS "checkFlags", a.updated_at::text AS "updatedAt",
      (extract(epoch FROM a.created_at) * 1000)::float8 AS "createdMs",
      jsonb_path_query_first(a.doubts,
        '$[*] ? (@.code == "read-from")') ->> 'shown' AS shown,
      ${factsSql(sql`a.story_id`)} AS facts
    FROM news_article a
    WHERE a.language = ${language} AND a.status = 'draft'
      AND a.approved_at IS NULL AND a.created_at = a.updated_at
      AND ${dueSql}
      ${only}
    ORDER BY a.created_at, a.id`)
  return found.rows.map((row) => {
    const { title, standfirst, body, modelName, checkFlags, ...due } = row
    const draft = { title, standfirst, body, modelName, checkFlags }
    return { ...due, draft: { ...draft, composedBy: 'model' } } as DueDraft
  })
}

/**
 * Stores the decision on a draft that is still the untouched one that was
 * read; its version and dates stay.
 *
 * @returns `null` when a person or another run got there first
 */
export const settleDueDraft = (
  storyId: number,
  { id, updatedAt }: Pick<DueDraft, 'id' | 'updatedAt'>,
  decide: Decide,
  options: GateOptions
): Promise<SavedDraft | null> =>
  db.transaction(async (tx) => {
    await lockStory(tx, storyId)
    const [current] = await tx
      .select({ id: newsArticle.id, slug: newsArticle.slug })
      .from(newsArticle)
      .where(
        and(
          eq(newsArticle.id, id),
          eq(newsArticle.status, 'draft'),
          eq(newsArticle.composedBy, 'model'),
          isNull(newsArticle.approvedAt),
          eq(newsArticle.createdAt, newsArticle.updatedAt),
          sql`${newsArticle.updatedAt}::text = ${updatedAt}`
        )
      )
      .for('update')
    if (!current) return null
    const ids = { articleId: current.id, storyId }
    const settled = await settle(tx, ids, decide, options)
    return { ...current, ...settled }
  })

/**
 * The facts and links of a story in one value: either of them may give a thin
 * story what it lacked.
 */
export const thinMarkSql = (storyId: SQL) => sql`(${factsSql(storyId)} || '|' ||
  (SELECT md5(coalesce(json_agg(json_build_array(entity_type, entity_id,
      confidence, is_main) ORDER BY entity_type, entity_id), '[]')::text)
    FROM news_story_entity WHERE story_id = ${storyId}))`

/** The marks of those among `ids` that have no article in any language. */
export const findUnwrittenMarks = async (
  ids: number[]
): Promise<Map<number, string>> => {
  const found = await db.execute(sql`SELECT s.id,
      ${thinMarkSql(sql`s.id`)} AS mark
    FROM news_story s WHERE s.id = ANY(${`{${ids.join()}}`}::int[])
      AND NOT EXISTS (SELECT 1 FROM news_article a WHERE a.story_id = s.id)`)
  return new Map(found.rows.map((row) => [Number(row.id), String(row.mark)]))
}
