/**
 * @module domains/auth/services/anonymous/types
 */

/** What the client may know about the visitor's user. */
export interface AnonymousUser {
  id: string
  isAnonymous: boolean
}

/** Result of creating an anonymous session. */
export interface AnonymousSession {
  user: AnonymousUser
  headers: Headers
}
