/**
 * What a reading of changed text left: the doubts only. The text, the version
 * and the dates stay, so nobody's open edit is lost.
 *
 * @module domains/news/repositories/news-draft/check-marks
 */
import { db } from '@db/client'
import { recordEvent } from '@news/repositories/news-event'
import type { Doubt } from '@news/utils/news-doubts'
import { sql } from 'drizzle-orm'
import { lockStory } from './settle'

export interface CheckMarks {
  articleId: number
  storyId: number
  /** The version and the doubts the reading started from. */
  version: string
  marked?: string
  doubts: Doubt[]
  editorId?: string
  details: Record<string, unknown>
}

/** @returns `false` when the article or its doubts changed meanwhile */
export const writeCheckMarks = ({
  articleId,
  storyId,
  version,
  marked,
  doubts,
  editorId,
  details,
}: CheckMarks): Promise<boolean> =>
  db.transaction(async (tx) => {
    await lockStory(tx, storyId)
    const same = marked
      ? sql`AND md5(doubts::text || check_flags::text) = ${marked}`
      : sql``
    const written = await tx.execute(sql`UPDATE news_article
      SET doubts = ${JSON.stringify(doubts)}::jsonb
      WHERE id = ${articleId} AND updated_at::text = ${version} ${same}
      RETURNING id`)
    if (!written.rows.length) return false
    await recordEvent(tx, {
      articleId,
      kind: 'read',
      editorId,
      details,
    })
    return true
  })
