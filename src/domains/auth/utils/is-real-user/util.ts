/**
 * Tells an account from an anonymous (visitor) session.
 *
 * @module domains/auth/utils/is-real-user/util
 */

/** The user fields the gate reads. */
export interface MaybeAnonymousUser {
  id: string
  isAnonymous?: boolean | null
}

/**
 * `true` when the user is an account, `false` for an anonymous session or no
 * user.
 *
 * @remarks
 * Use it wherever "signed in" means "has an account" (profile menu, account
 * settings, the sign-in hint cookie). Endpoints that only need a session to
 * attach data to keep using `requireAuthSession`, which accepts both.
 */
export const isRealUser = (
  user: MaybeAnonymousUser | null | undefined
): boolean => !!user && !user.isAnonymous
