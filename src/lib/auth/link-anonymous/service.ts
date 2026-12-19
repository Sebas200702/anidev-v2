/**
 * Link step of the anonymous plugin: the visitor became an account.
 *
 * @module lib/auth/link-anonymous/service
 */
import { logger } from '@utils/logger-util'
import { moveAllUserData } from './repository'

/** The part of Better Auth's `onLinkAccount` payload this step reads. */
export interface LinkAccountData {
  anonymousUser: { user: { id: string } }
  newUser: { user: { id: string; isAnonymous?: boolean | null } }
}

/**
 * Moves the data of the anonymous user to the user that signed up or in.
 *
 * @remarks
 * Throws on failure: Better Auth then skips deleting the anonymous user, so
 * nothing is lost and the visitor can retry the sign-in. Nothing happens when
 * the new user is the same one or is anonymous itself, or when the source
 * user is not anonymous (checked again inside the transaction).
 */
export const linkAnonymousAccount = async ({
  anonymousUser,
  newUser,
}: LinkAccountData): Promise<void> => {
  const anonymousId = anonymousUser.user.id
  const newId = newUser.user.id
  if (anonymousId === newId || newUser.user.isAnonymous) return
  const moved = await moveAllUserData(anonymousId, newId)
  if (!moved) {
    logger.warn(
      { anonymousId, newId },
      'Link skipped: the source user is not anonymous'
    )
    return
  }
  logger.info({ anonymousId, newId }, 'Anonymous data moved to the account')
}
