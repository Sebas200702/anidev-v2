/**
 * Notes on a draft that do not change it: its version stays.
 *
 * @module domains/news/repositories/news-draft/marks
 */
import { db } from '@db/client'
import { recordEvent } from '@news/repositories/news-event'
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
  await db.transaction(async (tx) => {
    const written = await tx.execute(sql`UPDATE news_article SET doubts = (
        SELECT coalesce(jsonb_agg(d), '[]'::jsonb)
        FROM jsonb_array_elements(doubts) d
        WHERE d->>'code' <> ALL(${replaced}::text[])
      ) || ${JSON.stringify(added)}::jsonb
      WHERE id = ${articleId} AND status = 'draft'
      RETURNING id`)
    // The note of what was read alone is nothing the history tells.
    const isTold = isChanged || deceased.length > 0
    if (written.rows.length && isTold) {
      await recordEvent(tx, { articleId, kind: 'read' })
    }
  })
}
