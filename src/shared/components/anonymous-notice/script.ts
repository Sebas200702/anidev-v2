/**
 * Shows the {@link AnonymousNotice} only while the session is a guest one.
 *
 * @module shared/components/anonymous-notice/script
 * @remarks
 * Pages are edge-cached and the same for everybody, so the notice ships
 * hidden and the client shell runtime calls this whenever the shell is
 * applied or changes (page load, `/api/user/me` answer, guest session created
 * on the same page). Anything marked `data-hide-for-guest` is hidden meanwhile.
 * It lives in the shell boot, not in its own script, to keep the client small.
 */
import { readCachedShell } from '@utils/client-session/storage'

/** Reveals the notice in `root` for a guest session, hides it otherwise. */
export const syncGuestNotice = (root: ParentNode = document): void => {
  const isGuest = readCachedShell()?.user.isAnonymous === true
  // The notice shows for a guest; whatever says the same thing to a plain
  // visitor (`data-hide-for-guest`) gives way to it.
  for (const el of root.querySelectorAll<HTMLElement>(
    '[data-anonymous-notice],[data-hide-for-guest]'
  )) {
    el.hidden = (el.dataset.anonymousNotice !== undefined) !== isGuest
  }
}
