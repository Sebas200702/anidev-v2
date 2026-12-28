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

/** As the model wrote it: nobody has saved or approved it. */
const UNTOUCHED = sql`a.composed_by = 'model' AND a.approved_at IS NULL
  AND a.created_at = a.updated_at`
const holds = (code: string) => sql`EXISTS (SELECT 1
  FROM jsonb_array_elements(a.doubts) d WHERE d->>'code' = ${code})`

/**
 * Drafts nobody has read, a rewrite or a person's text included; untouched
 * ones only the daily limit stopped; and changed text that is not checked.
 * Oldest first.
 */
export const findDueDrafts = async (
  language: string,
  storyId?: number
): Promise<DueDraft[]> => {
  const only = storyId ? sql`AND a.story_id = ${storyId}` : sql``
  const found = await db.execute(sql`SELECT a.id, a.story_id AS "storyId",
      a.slug, a.title, a.standfirst, a.body, a.model_name AS "modelName",
      a.composed_by AS "composedBy", a.check_flags AS "checkFlags",
      a.updated_at::text AS "updatedAt", (${UNTOUCHED}) AS "isUntouched",
      md5(a.doubts::text || a.check_flags::text) AS marked,
      (extract(epoch FROM a.updated_at) * 1000)::float8 AS "createdMs",
      a.doubts, ${factsSql(sql`a.story_id`)}
        || CASE WHEN ${UNTOUCHED} THEN '' ELSE a.updated_at::text END AS facts
    FROM news_article a
    WHERE a.language = ${language} AND a.status = 'draft' AND (
      (a.composed_by = 'model' AND a.approved_at IS NULL
        AND ${holds('no-reading')})
      OR (a.composed_by = 'person' AND ${holds('no-reading')})
      OR (${UNTOUCHED} AND ${holds('daily-limit')})
      OR a.doubts @> '[{"kind":"unchecked"}]'::jsonb)
      ${only}
    ORDER BY a.created_at, a.id`)
  return found.rows.map((row) => {
    const { title, standfirst, body, modelName, checkFlags, ...rest } = row
    const { composedBy: writer, ...due } = rest
    const draft = { title, standfirst, body, modelName, checkFlags }
    return {
      ...due,
      writer,
      draft: { ...draft, composedBy: 'model' },
    } as DueDraft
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
