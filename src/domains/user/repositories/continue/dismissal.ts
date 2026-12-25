/**
 * Titles removed from the continue list.
 *
 * @module domains/user/repositories/continue/dismissal
 */
import { db } from '@db/client'
import { continueDismissal } from '@db/schemas/continue-dismissal'
import { and, eq, gte, notExists, type SQLWrapper } from 'drizzle-orm'
import { wrapDb } from '@shared/errors/db-errors'

export type ContinueKind = 'anime' | 'manga'

/** Predicate: the title was not removed since its latest progress. */
export const notDismissed = (
  userId: string,
  kind: ContinueKind,
  mediaId: SQLWrapper,
  progressAt: SQLWrapper
) =>
  notExists(
    db
      .select({ mediaId: continueDismissal.mediaId })
      .from(continueDismissal)
      .where(
        and(
          eq(continueDismissal.userId, userId),
          eq(continueDismissal.kind, kind),
          eq(continueDismissal.mediaId, mediaId),
          gte(continueDismissal.dismissedAt, progressAt)
        )
      )
  )

/** Removes a title from the list; removing it again moves the date. */
export async function dismiss(
  userId: string,
  kind: ContinueKind,
  mediaId: number
): Promise<void> {
  return wrapDb('[CONTINUE_DISMISS]', { userId, kind, mediaId }, async () => {
    const dismissedAt = new Date()
    await db
      .insert(continueDismissal)
      .values({ userId, kind, mediaId, dismissedAt })
      .onConflictDoUpdate({
        target: [
          continueDismissal.userId,
          continueDismissal.kind,
          continueDismissal.mediaId,
        ],
        set: { dismissedAt },
      })
  })
}

/** Every removal of the account, for the entries a device keeps. */
export async function findDismissed(userId: string) {
  return wrapDb('[CONTINUE_DISMISSED]', { userId }, async () =>
    db
      .select({
        kind: continueDismissal.kind,
        mediaId: continueDismissal.mediaId,
        dismissedAt: continueDismissal.dismissedAt,
      })
      .from(continueDismissal)
      .where(eq(continueDismissal.userId, userId))
  )
}
