/**
 * Shows the {@link AnonymousNotice} only while the session is a guest one.
 *
 * @module shared/components/anonymous-notice/script
 * @remarks
 * Pages are edge-cached and the same for everybody, so the notice ships
 * hidden and this script reveals it from the client shell: on load, after
 * `/api/user/me` answers and when a guest session is created later on the
 * same page (`SHELL_CHANGED_EVENT`). Anything marked `data-hide-for-guest`
 * is hidden meanwhile.
 */
import { loadClientShell, readCachedShell } from '@utils/client-session'
import { SHELL_CHANGED_EVENT } from '@utils/client-session/storage'

const SELECTOR = '[data-anonymous-notice]'

const sync = (): void => {
  const isGuest = readCachedShell()?.user.isAnonymous === true
  for (const notice of document.querySelectorAll<HTMLElement>(SELECTOR)) {
    notice.hidden = !isGuest
  }
  // Elements that say the same thing for a plain visitor give way to it.
  for (const other of document.querySelectorAll<HTMLElement>(
    '[data-hide-for-guest]'
  )) {
    other.hidden = isGuest
  }
}

/** Wires every notice in the DOM; returns a disposer. */
export const initAnonymousNotice = (): (() => void) => {
  sync()
  document.addEventListener(SHELL_CHANGED_EVENT, sync)
  void loadClientShell()
    .then(sync)
    .catch(() => {})
  return () => document.removeEventListener(SHELL_CHANGED_EVENT, sync)
}
