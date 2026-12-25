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

const titleOf = (userId: string, kind: ContinueKind, mediaId: number) =>
  and(
    eq(continueDismissal.userId, userId),
    eq(continueDismissal.kind, kind),
    eq(continueDismissal.mediaId, mediaId)
  )

const write = (
  userId: string,
  kind: ContinueKind,
  mediaId: number,
  dismissedAt: Date
) =>
  db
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

/**
 * Removes a title from the list; removing it again moves the date.
 *
 * @returns The removal date it replaced, so an undo can put it back
 */
export async function dismiss(
  userId: string,
  kind: ContinueKind,
  mediaId: number
): Promise<Date | null> {
  return wrapDb('[CONTINUE_DISMISS]', { userId, kind, mediaId }, async () => {
    const [previous] = await db
      .select({ dismissedAt: continueDismissal.dismissedAt })
      .from(continueDismissal)
      .where(titleOf(userId, kind, mediaId))
    await write(userId, kind, mediaId, new Date())
    return previous?.dismissedAt ?? null
  })
}

/** Undoes a removal: the previous date again, or none at all. */
export async function restore(
  userId: string,
  kind: ContinueKind,
  mediaId: number,
  previousAt: Date | null
): Promise<void> {
  return wrapDb('[CONTINUE_RESTORE]', { userId, kind, mediaId }, async () => {
    if (previousAt) await write(userId, kind, mediaId, previousAt)
    else
      await db.delete(continueDismissal).where(titleOf(userId, kind, mediaId))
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
