/**
 * Storage, validation, and single-flight loading for the client session shell.
 *
 * @module shared/utils/client-session/storage
 */
import { isRealUser } from './real-user'
import type {
  ClientShellAppearance,
  ClientShellData,
  ClientShellUser,
  ClientThemeMode,
} from './types'

export const SHELL_STORAGE_KEY = 'anidev:shell:v1'
export const SESSION_HINT_COOKIE = 'anidev_signed_in'
/** Fired on `document` with the account's settings once `/api/user/me` answers. */
export const ACCOUNT_LOADED_EVENT = 'anidev:account-loaded'
const THEME_STYLE_ID = 'user-theme'

let cachedShell: ClientShellData | null | undefined
let pendingAppearance: ClientShellAppearance | null = null
let inFlight: Promise<ClientShellData | null> | null = null
let hasFetched = false

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isThemeMode = (value: unknown): value is ClientThemeMode =>
  value === 'dark' ||
  value === 'light' ||
  value === 'system' ||
  value === 'hour'

const isValidUser = (value: unknown): value is ClientShellUser =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.name === 'string' &&
  typeof value.email === 'string' &&
  (value.avatar === null || typeof value.avatar === 'string') &&
  typeof value.canVerifyEmail === 'boolean' &&
  (value.isAnonymous === undefined || typeof value.isAnonymous === 'boolean')

const isValidAppearance = (value: unknown): value is ClientShellAppearance =>
  isRecord(value) &&
  typeof value.themeCss === 'string' &&
  isThemeMode(value.themeMode)

const isValidShellData = (value: unknown): value is ClientShellData =>
  isRecord(value) &&
  isValidUser(value.user) &&
  isValidAppearance(value.appearance)

const readStorageRaw = (): unknown => {
  try {
    if (typeof window === 'undefined') return null
    const raw = window.localStorage.getItem(SHELL_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const writeStorageValue = (value: unknown): void => {
  try {
    if (typeof window === 'undefined') return
    if (value === null) {
      window.localStorage.removeItem(SHELL_STORAGE_KEY)
    } else {
      window.localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify(value))
    }
  } catch {
    // Storage may be unavailable (private mode, quota exceeded).
  }
}

/** Fired on `document` whenever the cached shell changes (guest created, account loaded, cleared). */
export const SHELL_CHANGED_EVENT = 'anidev:shell-changed'

const notifyShellChanged = (): void => {
  if (typeof document === 'undefined') return
  document.dispatchEvent(new CustomEvent(SHELL_CHANGED_EVENT))
}

const persistShell = (shell: ClientShellData | null): void => {
  cachedShell = shell
  pendingAppearance = null
  writeStorageValue(shell)
  notifyShellChanged()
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

/** True when the lightweight `anidev_signed_in` session hint cookie is set. */
export const hasSessionHintCookie = (): boolean => {
  if (typeof document === 'undefined') return false
  return document.cookie.split(';').some((entry) => {
    const [name, value] = entry.trim().split('=')
    return name === SESSION_HINT_COOKIE && Boolean(value)
  })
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

  const request = (async (): Promise<ClientShellData | null> => {
    try {
      const response = await fetch('/api/user/me', {
        credentials: 'same-origin',
      })
      if (!response.ok) return readCachedShell()
      const body: unknown = await response.json()
      if (!isRecord(body)) return readCachedShell()
      if (body.data === null) {
        // An expired session leaves its hint cookie behind: cached pages
        // would keep showing the old account.
        if (hasSessionHintCookie()) clearCachedShell()
        persistShell(null)
        hasFetched = true
        if (typeof document !== 'undefined') {
          document.dispatchEvent(
            new CustomEvent(ACCOUNT_LOADED_EVENT, { detail: null })
          )
        }
        return null
      }
      if (isValidShellData(body.data)) {
        // The settings are the settings module's, not part of the shell.
        const { account, ...shell } = body.data as ClientShellData & {
          account?: unknown
        }
        persistShell(shell)
        hasFetched = true
        // Preferences of a guest stay on the device: never hand them over.
        if (
          isRealUser(shell.user) &&
          account &&
          typeof document !== 'undefined'
        ) {
          document.dispatchEvent(
            new CustomEvent(ACCOUNT_LOADED_EVENT, { detail: account })
          )
        }
        return shell
      }
      return readCachedShell()
    } catch {
      return readCachedShell()
    }
  })()

  inFlight = request
  void request.finally(() => {
    if (inFlight === request) inFlight = null
  })
  return request
}

const GUEST_APPEARANCE: ClientShellAppearance = {
  themeCss: '',
  themeMode: 'dark',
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
    appearance: readCachedAppearance() ?? GUEST_APPEARANCE,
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
  if (typeof document !== 'undefined') {
    document.getElementById(THEME_STYLE_ID)?.remove()
    delete document.documentElement.dataset.themeMode
    try {
      document.cookie = `${SESSION_HINT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`
    } catch {
      // Ignore cookie write errors in restricted contexts.
    }
  }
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
