/**
 * Makes sure the browser has a server session before a server-bound write.
 *
 * @module shared/utils/ensure-session/util
 * @remarks
 * Anonymous users are created lazily: never on page load, only when a write
 * (list, playlist, progress, queue) needs somewhere to go. If the cached shell
 * already has a user (anonymous or real) nothing is requested. Otherwise one
 * single-flight `POST /api/auth/anonymous` creates the guest, caches it in the
 * client shell as `isAnonymous` and tells the registered
 * {@link onAnonymousSessionCreated} listeners (the player hands the device's
 * `:guest` progress over; this layer knows nothing about it). A refusal (403 bot guard, 429 rate limit) or a network error fails
 * soft: the caller keeps its local-only behaviour and nothing retries until
 * {@link FAILURE_COOLDOWN_MS} has passed, so there are no error loops.
 *
 * A write that answers `401` while the cached shell is anonymous means the
 * server session is gone: {@link withSessionRecovery} drops the stale guest
 * shell, recreates the session once and retries the write once.
 */
import {
  clearCachedShell,
  loadClientShell,
  readCachedShell,
  storeAnonymousShell,
} from '../client-session/storage'

const ENDPOINT = '/api/auth/anonymous'
/** Quiet period after a refused or failed creation. */
const FAILURE_COOLDOWN_MS = 5 * 60 * 1000

type AnonymousSessionListener = (userId: string) => void | Promise<void>

const listeners = new Set<AnonymousSessionListener>()

const notify = (userId: string): void => {
  for (const listener of listeners) {
    try {
      void Promise.resolve(listener(userId)).catch(() => {})
    } catch {
      // A listener never breaks the write that needed the session.
    }
  }
}

let inFlight: Promise<boolean> | null = null
let failedAt: number | null = null
let recovery: Promise<boolean> | null = null

const readCreatedUser = async (
  response: Response
): Promise<{ id: string; isAnonymous: boolean } | null> => {
  const body: unknown = await response.json().catch(() => null)
  const user = (body as { data?: { user?: unknown } } | null)?.data?.user
  if (typeof user !== 'object' || user === null) return null
  const { id, isAnonymous } = user as { id?: unknown; isAnonymous?: unknown }
  return typeof id === 'string' && id
    ? { id, isAnonymous: isAnonymous === true }
    : null
}

const create = async (): Promise<boolean> => {
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      credentials: 'same-origin',
    })
    if (!response.ok) return false
    const user = await readCreatedUser(response)
    if (!user) return false
    if (!user.isAnonymous) {
      // The server already had a real session: adopt it as it is.
      return (await loadClientShell({ force: true })) !== null
    }
    storeAnonymousShell(user.id)
    notify(user.id)
    return true
  } catch {
    return false
  }
}

/**
 * Resolves `true` when a session exists (and its cookie is set) so the caller
 * can send its write; `false` when none could be created.
 */
export const ensureSession = (): Promise<boolean> => {
  const user = readCachedShell()?.user
  if (user) {
    if (user.isAnonymous) notify(user.id)
    return Promise.resolve(true)
  }
  if (inFlight) return inFlight
  if (failedAt !== null && Date.now() - failedAt < FAILURE_COOLDOWN_MS) {
    return Promise.resolve(false)
  }
  const request = create().then((ok) => {
    failedAt = ok ? null : Date.now()
    return ok
  })
  inFlight = request
  void request.finally(() => {
    if (inFlight === request) inFlight = null
  })
  return request
}

/**
 * Registers a listener run with the anonymous user id each time a guest
 * session is created or found in the cached shell; returns its disposer.
 * Listeners own their idempotency and must not throw.
 */
export const onAnonymousSessionCreated = (
  listener: AnonymousSessionListener
): (() => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Forgets the in-flight request and the failure latch (tests). */
export const resetEnsureSession = (): void => {
  inFlight = null
  failedAt = null
  recovery = null
  listeners.clear()
}

/**
 * After a write answered `401` while the cached shell says "anonymous": the
 * server session is gone, so drop the stale guest shell and let
 * {@link ensureSession} create or adopt one.
 *
 * @remarks
 * Single-flight (concurrent 401s share one recovery) and bound by the same
 * cooldown as creation, so a refused creation is not retried in a loop. A real
 * account's shell is never touched: its 401 is a sign-in matter, not ours.
 *
 * @returns `true` when a session is ready and the write can be retried
 */
const recoverSession = (): Promise<boolean> => {
  if (recovery) return recovery
  if (!readCachedShell()?.user.isAnonymous) return Promise.resolve(false)
  clearCachedShell()
  const attempt = ensureSession().then((ok) => {
    recovery = null
    return ok
  })
  recovery = attempt
  return attempt
}

/**
 * Sends a server write and, on a `401` with a stale guest shell, recovers the
 * session and sends it once more.
 *
 * @param send - Performs the request; called at most twice
 * @returns The first response, or the retry's when a session was recovered
 */
export const withSessionRecovery = async (
  send: () => Promise<Response>
): Promise<Response> => {
  const first = await send()
  if (first.status !== 401) return first
  return (await recoverSession()) ? send() : first
}
