/**
 * Whether this viewer can sync watch progress with the account.
 *
 * @module domains/player/engines/episode/progress/auth-state
 * @remarks
 * The server renders `data-signed-in` on the page's player dock (from
 * `locals.user`), so the client never probes the API to learn it: anonymous
 * viewers skip the account endpoints and use the local fallback only. A 401
 * answer (expired session) latches the same state off until the next full
 * page load, so a rejected endpoint is never called again.
 */
const DOCK_SELECTOR = '[data-player-dock][data-signed-in]'

let isRejected = false

/** Stops every account call for this page session (a 401 was received). */
export const markUnauthorized = (): void => {
  isRejected = true
}

/** Clears the latch (tests). */
export const resetAuthState = (): void => {
  isRejected = false
}

/**
 * `true` when account sync may be attempted: the dock says signed in, or no
 * dock is on the page (unknown keeps the previous behaviour).
 */
export const isSignedIn = (): boolean => {
  if (isRejected) return false
  if (typeof document === 'undefined') return true
  const dock = document.querySelector<HTMLElement>(DOCK_SELECTOR)
  return dock ? dock.dataset.signedIn === 'true' : true
}
