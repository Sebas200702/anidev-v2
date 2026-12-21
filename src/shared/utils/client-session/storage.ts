/**
 * Storage, validation, and single-flight loading for the client session shell.
 *
 * @module shared/utils/client-session/storage
 */
import { requestClientShell } from './fetch-shell'
import { clearShellDom } from './shell-dom'
import { hasSessionHintCookie } from './session-hint'
import { readStorageRaw, writeStorageValue } from './shell-storage-io'
import {
  isRecord,
  isValidAppearance,
  isValidShellData,
} from './shell-validation'

export { SESSION_HINT_COOKIE, hasSessionHintCookie } from './session-hint'
export { SHELL_STORAGE_KEY } from './shell-storage-io'
import type { ClientShellAppearance, ClientShellData } from './types'

export { ACCOUNT_LOADED_EVENT } from './fetch-shell'

let cachedShell: ClientShellData | null | undefined
let pendingAppearance: ClientShellAppearance | null = null
let inFlight: Promise<ClientShellData | null> | null = null
let hasFetched = false

/** Fired on `document` whenever the cached shell changes (guest created, account loaded, cleared). */
export const SHELL_CHANGED_EVENT = 'anidev:shell-changed'

const persistShell = (shell: ClientShellData | null): void => {
  cachedShell = shell
  pendingAppearance = null
  writeStorageValue(shell)
  globalThis.document?.dispatchEvent(new CustomEvent(SHELL_CHANGED_EVENT))
}

/** Reads the cached shell from memory or `localStorage`, returning `null` if absent or malformed. */
export const readCachedShell = (): ClientShellData | null => {
  if (cachedShell !== undefined) return cachedShell
  const parsed = readStorageRaw()
  if (isValidShellData(parsed)) {
    cachedShell = parsed
    return parsed
  }
  return null
}

/** Reads cached appearance even when only appearance was saved (e.g. from `/onboarding/theme`). */
export const readCachedAppearance = (): ClientShellAppearance | null => {
  const shell = readCachedShell()
  if (shell) return shell.appearance
  if (pendingAppearance) return pendingAppearance
  const parsed = readStorageRaw()
  if (isRecord(parsed) && isValidAppearance(parsed.appearance)) {
    pendingAppearance = parsed.appearance
    return parsed.appearance
  }
  return null
}

/** True when `/api/user/me` confirmed the visitor is anonymous (`data: null`) and no session hint cookie has appeared since. */
export const hasConfirmedAnonymous = (): boolean =>
  hasFetched && cachedShell === null && !hasSessionHintCookie()

/**
 * Single-flight loader for `/api/user/me`.
 * Caches the result in memory for the tab and syncs `localStorage`.
 */
export const loadClientShell = (options?: {
  force?: boolean
}): Promise<ClientShellData | null> => {
  if (!options?.force) {
    if (inFlight) return inFlight
    const hasHint = hasSessionHintCookie()
    if (hasFetched && (cachedShell !== null || !hasHint)) {
      return Promise.resolve(cachedShell ?? null)
    }
    if (!hasHint && !readCachedShell()) {
      cachedShell = null
      hasFetched = true
      return Promise.resolve(null)
    }
  }

  const request = requestClientShell({
    readCached: readCachedShell,
    clearCached: clearCachedShell,
    persist: persistShell,
    markFetched: () => {
      hasFetched = true
    },
  })

  inFlight = request
  void request.finally(() => {
    if (inFlight === request) inFlight = null
  })
  return request
}

/**
 * Caches the anonymous user the server just created, so the shell sees a
 * session without another `/api/user/me` round trip. Keeps any look already
 * cached for this browser.
 */
export const storeAnonymousShell = (userId: string): ClientShellData => {
  const shell: ClientShellData = {
    user: {
      id: userId,
      name: 'Guest',
      email: '',
      avatar: null,
      canVerifyEmail: false,
      isAnonymous: true,
    },
    appearance: readCachedAppearance() ?? { themeCss: '', themeMode: 'dark' },
  }
  persistShell(shell)
  hasFetched = true
  return shell
}

/** Clears memory, `localStorage`, `#user-theme`, and `dataset.themeMode`. */
export const clearCachedShell = (): void => {
  cachedShell = undefined
  pendingAppearance = null
  inFlight = null
  hasFetched = false
  writeStorageValue(null)
  clearShellDom()
}

/** Updates cached appearance in memory and `localStorage` so the next navigation keeps it. */
export const updateCachedAppearance = (
  appearance: ClientShellAppearance
): void => {
  const current = readCachedShell()
  if (current) {
    persistShell({ ...current, appearance })
    return
  }
  pendingAppearance = appearance
  writeStorageValue({ appearance })
}

/** Clears the in-memory fetch gate so the next `loadClientShell()` refetches from `/api/user/me`. */
export const invalidateCachedShell = (): void => {
  inFlight = null
  hasFetched = false
}
