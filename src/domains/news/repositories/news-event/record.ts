/**
 * The only write of `news_article_event`: an insert, in the transaction of the
 * change it records, taken from the article as that change left it.
 *
 * @module domains/news/repositories/news-event/record
 */
import type { db } from '@db/client'
import { sql } from 'drizzle-orm'
import type { NewEvent } from './types'

type Executor = Pick<typeof db, 'execute'>

export const recordEvent = (
  tx: Executor,
  {
    articleId,
    kind,
    editorId = null,
    isPerson = !!editorId,
    hasText = false,
    details = {},
  }: NewEvent
) => {
  const actor = isPerson ? 'person' : 'system'
  return tx.execute(sql`INSERT INTO news_article_event
      (article_id, actor, actor_id, kind, title, standfirst, body, doubts,
       details)
    SELECT id, ${actor}, ${editorId}, ${kind},
      CASE WHEN ${hasText}::boolean THEN title END,
      CASE WHEN ${hasText}::boolean THEN standfirst END,
      CASE WHEN ${hasText}::boolean THEN body END,
      coalesce((SELECT jsonb_agg(d) FROM jsonb_array_elements(doubts) d
        WHERE d->>'code' <> 'read-from'), '[]'::jsonb),
      ${JSON.stringify(details)}::jsonb
        || jsonb_build_object('flags', check_flags)
    FROM news_article WHERE id = ${articleId}`)
}
