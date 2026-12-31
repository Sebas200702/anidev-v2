/**
 * @module domains/news/repositories/news-review/link
 */
import type { db } from '@db/client'
import { newsStoryEntity } from '@db/schemas/news-story'
import { eq, sql } from 'drizzle-orm'
import type { ReviewWrite } from './types'

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

/**
 * Only links at 0.9 or more are public. The chosen one becomes certain and
 * main; "no entry" lowers all of them, keeping the rows as candidates.
 */
export const chooseLink = async (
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
  // The story may not link it yet: an editor found it in the catalog.
  const chosen = { isMain: true, confidence: 1 }
  const { storyId: story, entityType, entityId } = newsStoryEntity
  await tx
    .insert(newsStoryEntity)
    .values({
      storyId,
      entityType: entry.type,
      entityId: entry.id,
      ...chosen,
    })
    .onConflictDoUpdate({
      target: [story, entityType, entityId],
      set: chosen,
    })
}
