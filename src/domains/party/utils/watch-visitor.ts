/**
 * Tells the cached lobby who is looking: an account or a guest.
 *
 * @module domains/party/utils/watch-visitor
 */
import {
  type ClientShellData,
  isRealUser,
  loadClientShell,
  readCachedShell,
} from '@utils/client-session'
import { hasConfirmedAnonymous } from '@utils/client-session/storage'

/**
 * Calls `apply` with the cached answer right away and again with the loaded
 * one.
 *
 * @remarks
 * While the session is unknown (the lookup failed with nothing cached) it is
 * not called, so the page keeps the server markup: room links, which the
 * room's door answers for anybody, and the form, which the API refuses
 * without an account.
 */
export const watchVisitor = (apply: (isGuest: boolean) => void): void => {
  const answer = (shell: ClientShellData | null) => {
    if (shell) apply(!isRealUser(shell.user))
    else if (hasConfirmedAnonymous()) apply(true)
  }
  const cached = readCachedShell()
  if (cached) answer(cached)
  void loadClientShell()
    .then(answer)
    .catch(() => {})
}
