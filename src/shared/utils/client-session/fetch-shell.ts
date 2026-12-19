/**
 * `/api/user/me` request for the client shell: parses the answer, persists it
 * through the storage hooks and announces the account to the settings module.
 *
 * @module shared/utils/client-session/fetch-shell
 */
import { isRealUser } from './real-user'
import { hasSessionHintCookie } from './session-hint'
import { isRecord, isValidShellData } from './shell-validation'
import type { ClientShellData } from './types'

/** Fired on `document` with the account's settings once `/api/user/me` answers. */
export const ACCOUNT_LOADED_EVENT = 'anidev:account-loaded'

/** Storage side effects the request needs from the shell cache. */
export interface ShellRequestHooks {
  readCached: () => ClientShellData | null
  clearCached: () => void
  persist: (shell: ClientShellData | null) => void
  markFetched: () => void
}

export const requestClientShell = async (
  hooks: ShellRequestHooks
): Promise<ClientShellData | null> => {
  try {
    const response = await fetch('/api/user/me', {
      credentials: 'same-origin',
    })
    if (!response.ok) return hooks.readCached()
    const body: unknown = await response.json()
    if (!isRecord(body)) return hooks.readCached()
    if (body.data === null) {
      // An expired session leaves its hint cookie behind: cached pages
      // would keep showing the old account.
      if (hasSessionHintCookie()) hooks.clearCached()
      hooks.persist(null)
      hooks.markFetched()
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
      hooks.persist(shell)
      hooks.markFetched()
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
    return hooks.readCached()
  } catch {
    return hooks.readCached()
  }
}
