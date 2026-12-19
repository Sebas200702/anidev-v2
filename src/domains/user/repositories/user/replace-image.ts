/**
 * Atomic profile image replacement that reports the key it replaced.
 *
 * @module domains/user/repositories/user/replace-image
 */
import { db } from '@db/client'
import { profile } from '@db/schemas/profile'
import type { NewUserProfileDB, UserProfileDB } from '@user/types/user-db-types'
import { eq } from 'drizzle-orm'

/** Updated profile row plus the storage key it replaced (`null` if none). */
export interface ReplacedProfileImage {
  profile: UserProfileDB
  previousKey: string | null
}

/**
 * Reads the old key under `FOR UPDATE` and writes `patch` in one transaction.
 *
 * @remarks
 * The old key is read under `FOR UPDATE` in the same transaction as the
 * write, so concurrent uploads each delete the object they really replaced
 * and none is orphaned in object storage.
 */
export const replaceImage = (
  userId: string,
  patch: Partial<NewUserProfileDB>,
  keyColumn: 'avatarKey' | 'bannerKey'
): Promise<ReplacedProfileImage | undefined> =>
  db.transaction(async (tx) => {
    const [current] = await tx
      .select({ previousKey: profile[keyColumn] })
      .from(profile)
      .where(eq(profile.id, userId))
      .for('update')
    if (!current) return undefined
    const [row] = await tx
      .update(profile)
      .set(patch)
      .where(eq(profile.id, userId))
      .returning()
    return row ? { profile: row, previousKey: current.previousKey } : undefined
  })
