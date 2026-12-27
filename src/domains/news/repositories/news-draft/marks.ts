/**
 * Notes on a draft that do not change it: its version stays.
 *
 * @module domains/news/repositories/news-draft/marks
 */
import { db } from '@db/client'
import { sql } from 'drizzle-orm'
import type { FactsMark } from './types'

/** `isChanged` also leaves the doubt a person sees. */
export const writeFactsMark = async (
  articleId: number,
  mark: FactsMark,
  isChanged: boolean
): Promise<void> => {
  const added = [
    ...(isChanged ? [{ code: 'facts-changed' }] : []),
    { code: 'read-from', ...mark },
  ]
  const replaced = isChanged
    ? sql`('read-from', 'facts-changed')`
    : sql`('read-from')`
  await db.execute(sql`UPDATE news_article SET doubts = (
      SELECT coalesce(jsonb_agg(d), '[]'::jsonb)
      FROM jsonb_array_elements(doubts) d
      WHERE d->>'code' NOT IN ${replaced}
    ) || ${JSON.stringify(added)}::jsonb
    WHERE id = ${articleId} AND status = 'draft'`)
}

/** A person asked for it: the automatic run no longer owns this draft. */
export const writeAsked = async (articleId: number): Promise<void> => {
  await db.execute(sql`UPDATE news_article
    SET created_at = updated_at - interval '1 second'
    WHERE id = ${articleId}`)
}
