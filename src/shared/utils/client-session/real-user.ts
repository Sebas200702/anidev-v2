/**
 * Tells a real account from an anonymous (guest) session.
 *
 * @module shared/utils/client-session/real-user
 * @remarks
 * Pure and DOM-free, so server code can use it too. Shells cached before the
 * `isAnonymous` flag existed have no flag and count as real accounts.
 */

/** Anything with the optional anonymous flag (shell user, session user). */
export interface MaybeAnonymousUser {
  readonly isAnonymous?: boolean | null
}

/**
 * `true` only for a person with an account: a user that exists and is not
 * anonymous. Anonymous users are treated as visitors by the UI.
 */
export const isRealUser = (
  user: MaybeAnonymousUser | null | undefined
): boolean => !!user && !user.isAnonymous
