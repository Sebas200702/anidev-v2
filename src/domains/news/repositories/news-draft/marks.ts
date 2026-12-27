/**
 * Notes on a draft that do not change it: its version stays.
 *
 * @module domains/news/repositories/news-draft/marks
 */
import { db } from '@db/client'
import { sql } from 'drizzle-orm'
import type { Doubt } from '@news/utils/news-doubts'
import type { FactsMark } from './types'

/**
 * `isChanged` also leaves the doubt a person sees, and `deceased` the one about
 * somebody who died, whoever wrote the text.
 */
export const writeFactsMark = async (
  articleId: number,
  mark: FactsMark,
  isChanged: boolean,
  deceased: Doubt[]
): Promise<void> => {
  const added: Doubt[] = [
    ...deceased,
    ...(isChanged ? [{ code: 'facts-changed' as const }] : []),
    { code: 'read-from', ...mark },
  ]
  const replaced = `{${added.map(({ code }) => code).join()}}`
  await db.execute(sql`UPDATE news_article SET doubts = (
      SELECT coalesce(jsonb_agg(d), '[]'::jsonb)
      FROM jsonb_array_elements(doubts) d
      WHERE d->>'code' <> ALL(${replaced}::text[])
    ) || ${JSON.stringify(added)}::jsonb
    WHERE id = ${articleId} AND status = 'draft'`)
}

/** A person asked for it: the automatic run no longer owns this draft. */
export const writeAsked = async (articleId: number): Promise<void> => {
  await db.execute(sql`UPDATE news_article
    SET created_at = updated_at - interval '1 second'
    WHERE id = ${articleId}`)
}
