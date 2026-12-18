/**
 * Makes sure the browser has a server session before a server-bound write.
 *
 * @module shared/utils/ensure-session/util
 * @remarks
 * Anonymous users are created lazily: never on page load, only when a write
 * (list, playlist, progress, queue) needs somewhere to go. If the cached shell
 * already has a user (anonymous or real) nothing is requested. Otherwise one
 * single-flight `POST /api/auth/anonymous` creates the guest, caches it in the
 * client shell as `isAnonymous` and hands the device's `:guest` progress to it
 * once. A refusal (403 bot guard, 429 rate limit) or a network error fails
 * soft: the caller keeps its local-only behaviour and nothing retries until
 * {@link FAILURE_COOLDOWN_MS} has passed, so there are no error loops.
 */
import { uploadGuestProgress } from '@player/services/guest-upload'
import {
  loadClientShell,
  readCachedShell,
  storeAnonymousShell,
} from '../client-session/storage'

const ENDPOINT = '/api/auth/anonymous'
/** Quiet period after a refused or failed creation. */
const FAILURE_COOLDOWN_MS = 5 * 60 * 1000

let inFlight: Promise<boolean> | null = null
let failedAt: number | null = null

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
    void uploadGuestProgress(user.id)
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
    if (user.isAnonymous) void uploadGuestProgress(user.id)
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

/** Forgets the in-flight request and the failure latch (tests). */
export const resetEnsureSession = (): void => {
  inFlight = null
  failedAt = null
}
