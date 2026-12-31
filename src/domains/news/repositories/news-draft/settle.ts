/**
 * Decides, in the transaction that stored a draft, whether it publishes.
 *
 * @module domains/news/repositories/news-draft/settle
 */
import type { db } from '@db/client'
import { newsArticle } from '@db/schemas/news-article'
import {
  adultLinkSql,
  shownSql,
  visibleLink,
} from '@news/repositories/news-article'
import { recordEvent } from '@news/repositories/news-event'
import { LINK_MIN_CONFIDENCE } from '@news/utils/news-links'
import { eq, sql } from 'drizzle-orm'
import type { Decide, GateOptions, SavedDraft } from './types'

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

/** Before any article row, the order the scraper locks in. */
export const lockStory = (tx: Tx, storyId: number) =>
  tx.execute(sql`SELECT 1 FROM news_story WHERE id = ${storyId} FOR UPDATE`)

/** Automatic publications since midnight UTC. */
export const countPublishedToday = async (tx: Pick<Tx, 'execute'>) => {
  const today = await tx.execute(sql`SELECT count(*)::int AS n FROM news_article
    WHERE approved_via = 'system'
      AND approved_at >= date_trunc('day', now(), 'UTC')`)
  return Number(today.rows[0]?.n)
}

const readEvidence = async (tx: Tx, storyId: number, shown: string) => {
  // Held until commit, so the daily cap cannot be passed by two at once.
  await tx.execute(
    sql`SELECT pg_advisory_xact_lock(hashtext('news:auto-publish'))`
  )
  const sure = sql.raw(`${LINK_MIN_CONFIDENCE}::real`)
  const main = await tx.execute(sql`SELECT 1 FROM news_story_entity l
    WHERE l.story_id = ${storyId} AND l.is_main AND l.confidence >= ${sure}
      AND ${visibleLink} LIMIT 1`)
  const adult = await tx.execute(adultLinkSql(storyId))
  const now = await tx.execute(shownSql(storyId))
  return {
    hasSureMain: main.rows.length > 0,
    isAdult: adult.rows.length > 0,
    isStillShown: now.rows[0]?.shown === shown,
    publishedToday: await countPublishedToday(tx),
  }
}

/** A reading is kept when a reader answered; its pages, whenever read. */
const record = async (
  tx: Tx,
  articleId: number,
  kind: 'written' | 'rewritten' | null,
  { record: told = {} }: GateOptions,
  details: { would_publish: boolean },
  isPublished: boolean
) => {
  const { editorId, models, evidence } = told
  const isRead = !!evidence?.sentences.length
  const kept = { ...details, ...(evidence && { evidence }) }
  if (kind) {
    await recordEvent(tx, {
      articleId,
      kind,
      editorId,
      hasText: true,
      details: { ...(isRead ? details : kept), ...(models && { models }) },
    })
  }
  if (isRead) {
    await recordEvent(tx, {
      articleId,
      kind: 'read',
      details: { ...kept, ...(models && { models }) },
    })
  }
  if (isPublished) await recordEvent(tx, { articleId, kind: 'published' })
}

/** @returns Whether the article is now public. Nothing else ends it here. */
export const settle = async (
  tx: Tx,
  { articleId, storyId }: { articleId: number; storyId: number },
  decide: Decide,
  options: GateOptions,
  kind: 'written' | 'rewritten' | null = null
): Promise<Pick<SavedDraft, 'isPublished'>> => {
  const { canPublish, shown, mark, checkFlags, notes = [], dry } = options
  const seen = await readEvidence(tx, storyId, shown)
  const doubts = decide(seen)
  // Without a dry decision the system is taken to refuse it.
  const details = { would_publish: !!dry && dry(seen).length === 0 }
  const isPublished = canPublish && doubts.length === 0
  await tx
    .update(newsArticle)
    .set({
      // With the sources and links it was written from, for a later judgment.
      doubts: mark
        ? [...doubts, ...notes, { code: 'read-from', ...mark, shown }]
        : [...doubts, ...notes],
      ...(checkFlags && { checkFlags }),
      ...(isPublished && {
        status: 'published' as const,
        publishedAt: sql`coalesce(${newsArticle.publishedAt}, now())`,
        approvedAt: sql`now()`,
        approvedVia: 'system' as const,
        approvedBy: null,
      }),
    })
    .where(eq(newsArticle.id, articleId))
  await record(tx, articleId, kind, options, details, isPublished)
  return { isPublished }
}
