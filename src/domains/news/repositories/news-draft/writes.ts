/**
 * @module domains/news/repositories/news-draft/writes
 */
import { db } from '@db/client'
import { newsArticle } from '@db/schemas/news-article'
import type { NewsBlock, NewsDraft } from '@news/types'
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

/** An editor's own choices survive a rewrite. */
const editorBlocks = (body: unknown): NewsBlock[] =>
  (body as NewsBlock[]).filter(
    (block) => block.type === 'note' || block.type === 'artwork'
  )

/**
 * Keeps the slug of an article that was ever published.
 *
 * @returns `null` when the article is no longer the draft that was read: the
 * untouched machine one, or with `isOverwrite` any draft of that version.
 */
export const updateMachineDraft = (
  storyId: number,
  article: ExistingArticle,
  draft: NewsDraft,
  isOverwrite = false
): Promise<SavedDraft | null> =>
  db.transaction(async (tx) => {
    const [current] = await tx
      .select({
        slug: newsArticle.slug,
        body: newsArticle.body,
        publishedAt: newsArticle.publishedAt,
      })
      .from(newsArticle)
      .where(eq(newsArticle.id, article.id))
      .for('update')
    if (!current) return null
    const slug = current.publishedAt
      ? current.slug
      : await freeSlug(tx, draft.title, storyId, article.id)
    const body = [...draft.body, ...editorBlocks(current.body)]
    const untouched = isOverwrite
      ? []
      : [
          inArray(newsArticle.composedBy, ['model', 'template']),
          isNull(newsArticle.approvedAt),
        ]
    const [saved] = await tx
      .update(newsArticle)
      .set({ ...draft, body, slug, updatedAt: sql`now()` })
      .where(
        and(
          eq(newsArticle.id, article.id),
          eq(newsArticle.status, 'draft'),
          ...untouched,
          sql`${newsArticle.updatedAt}::text = ${article.updatedAt}`
        )
      )
      .returning({ id: newsArticle.id, slug: newsArticle.slug })
    return saved ?? null
  })
