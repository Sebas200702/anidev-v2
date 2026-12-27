/**
 * An editor's writes. Every one names the version it was based on.
 *
 * @module domains/news/repositories/news-review/writes
 */
import { db } from '@db/client'
import { newsArticle } from '@db/schemas/news-article'
import { newsStoryEntity } from '@db/schemas/news-story'
import { and, eq, sql } from 'drizzle-orm'
import type { ArticleStatus, ReviewWrite } from './types'

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

const sameVersion = (id: number, version: string) =>
  and(eq(newsArticle.id, id), sql`${newsArticle.updatedAt}::text = ${version}`)

const saved = { id: newsArticle.id, slug: newsArticle.slug }

/**
 * Only links at 0.9 or more are public. The chosen one becomes certain and
 * main; "no entry" lowers all of them, keeping the rows as candidates.
 */
const chooseLink = async (
  tx: Tx,
  storyId: number,
  { entry }: NonNullable<ReviewWrite['link']>
) => {
  const ofStory = eq(newsStoryEntity.storyId, storyId)
  if (!entry) {
    await tx
      .update(newsStoryEntity)
      .set({
        isMain: false,
        confidence: sql`LEAST(${newsStoryEntity.confidence}, 0.5)`,
      })
      .where(ofStory)
    return
  }
  await tx.update(newsStoryEntity).set({ isMain: false }).where(ofStory)
  await tx
    .update(newsStoryEntity)
    .set({ isMain: true, confidence: 1 })
    .where(
      and(
        ofStory,
        eq(newsStoryEntity.entityType, entry.type),
        eq(newsStoryEntity.entityId, entry.id)
      )
    )
}

/**
 * The slug is never written here: it freezes with what the composer gave it.
 *
 * @returns `null` when the version is no longer current.
 */
export const writeArticle = ({
  id,
  version,
  values,
  link,
  publish,
}: ReviewWrite) =>
  db.transaction(async (tx) => {
    const [row] = await tx
      .update(newsArticle)
      .set({
        ...values,
        updatedAt: sql`now()`,
        ...(publish && {
          status: 'published' as const,
          publishedAt: sql`coalesce(${newsArticle.publishedAt}, now())`,
          approvedAt: sql`now()`,
          approvedBy: publish.approvedBy,
        }),
      })
      .where(sameVersion(id, version))
      .returning({ ...saved, storyId: newsArticle.storyId })
    if (!row) return null
    if (link) await chooseLink(tx, row.storyId, link)
    return { id: row.id, slug: row.slug }
  })

export const moveArticle = async (
  id: number,
  version: string,
  from: ArticleStatus,
  to: ArticleStatus
) => {
  const [row] = await db
    .update(newsArticle)
    .set({ status: to, updatedAt: sql`now()` })
    .where(and(sameVersion(id, version), eq(newsArticle.status, from)))
    .returning(saved)
  return row ?? null
}
