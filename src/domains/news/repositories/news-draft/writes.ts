/**
 * @module domains/news/repositories/news-draft/writes
 */
import { db } from '@db/client'
import { newsArticle } from '@db/schemas/news-article'
import type { NewsDraft } from '@news/types'
import { newsSlug } from '@news/utils/news-slug'
import { and, eq, inArray, isNull, ne, sql } from 'drizzle-orm'
import type { ExistingArticle, SavedDraft } from './types'

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

/** Held until commit, so two stories cannot take one slug. */
const freeSlug = async (
  tx: Tx,
  title: string,
  storyId: number,
  ownId = 0
): Promise<string> => {
  await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('news:slug'))`)
  const base = newsSlug(title)
  for (let n = 0; ; n++) {
    const slug = [base, ...(n ? [storyId] : []), ...(n > 1 ? [n] : [])].join(
      '-'
    )
    const [taken] = await tx
      .select({ id: newsArticle.id })
      .from(newsArticle)
      .where(and(eq(newsArticle.slug, slug), ne(newsArticle.id, ownId)))
      .limit(1)
    if (!taken) return slug
  }
}

/** @returns `null` when the story already has an article in that language. */
export const insertArticle = (
  storyId: number,
  language: string,
  draft: NewsDraft
): Promise<SavedDraft | null> =>
  db.transaction(async (tx) => {
    const slug = await freeSlug(tx, draft.title, storyId)
    const [saved] = await tx
      .insert(newsArticle)
      .values({ ...draft, storyId, language, slug, status: 'draft' })
      .onConflictDoNothing({
        target: [newsArticle.storyId, newsArticle.language],
      })
      .returning({ id: newsArticle.id, slug: newsArticle.slug })
    return saved ?? null
  })

/**
 * @returns `null` when the article is no longer the untouched machine draft
 * that was read.
 */
export const updateMachineDraft = (
  storyId: number,
  article: ExistingArticle,
  draft: NewsDraft
): Promise<SavedDraft | null> =>
  db.transaction(async (tx) => {
    const slug = await freeSlug(tx, draft.title, storyId, article.id)
    const [saved] = await tx
      .update(newsArticle)
      .set({ ...draft, slug, updatedAt: sql`now()` })
      .where(
        and(
          eq(newsArticle.id, article.id),
          eq(newsArticle.status, 'draft'),
          inArray(newsArticle.composedBy, ['model', 'template']),
          isNull(newsArticle.approvedAt),
          sql`${newsArticle.updatedAt}::text = ${article.updatedAt}`
        )
      )
      .returning({ id: newsArticle.id, slug: newsArticle.slug })
    return saved ?? null
  })
