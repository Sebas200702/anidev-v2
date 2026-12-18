/**
 * Whether this viewer can sync watch progress with the account.
 *
 * @module domains/player/engines/episode/progress/auth-state
 * @remarks
 * The server renders `data-signed-in` on the page's player dock (from
 * `locals.user`), so the client never probes the API to learn it: anonymous
 * viewers skip the account endpoints and use the local fallback only. On
 * edge-cached pages `data-signed-in` starts as `"false"` until client shell
 * hydration flips it, so `readCachedShell()?.user` serves as a synchronous
 * fallback if playback starts before `astro:page-load`. A 401 answer (expired
 * session) latches the same state off until the next full page load, so a
 * rejected endpoint is never called again.
 */
import { isAccountSyncOn } from '@settings/utils/sync-mode'
import { readCachedShell } from '@utils/client-session'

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
 * `true` when a server session is known to exist (a real account or an
 * anonymous one): the dock says signed in, the cached client shell holds a
 * user, or no dock is on the page (unknown keeps the previous behaviour).
 * The dock's `data-signed-in` is real-account only; guests come from the shell.
 */
export const isSignedIn = (): boolean => {
  if (isRejected) return false
  if (typeof document === 'undefined') return true
  const dock = document.querySelector<HTMLElement>(DOCK_SELECTOR)
  if (!dock) return true
  if (dock.dataset.signedIn === 'true') return true
  return readCachedShell()?.user != null
}

/**
 * `true` when progress may go to the account: {@link isSignedIn} and the
 * "same on all my devices" switch is not off. Local progress never asks.
 */
export const canSyncProgress = (): boolean => isSignedIn() && isAccountSyncOn()

/**
 * `true` when progress may be *written* to the server: nothing rejected it and
 * the sync switch is not off. A visitor passes too, because the first write
 * creates their guest session (`ensureSession`) before it is sent.
 */
export const canUploadProgress = (): boolean => !isRejected && isAccountSyncOn()
