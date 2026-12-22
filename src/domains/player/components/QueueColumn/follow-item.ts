/**
 * Moves the page to an episode or chapter picked from the queue.
 *
 * @module domains/player/components/QueueColumn/follow-item
 * @remarks
 * Loaded on demand by the queue actions: it reaches Astro's client router,
 * which only exists in the browser bundle.
 */
import { navigateTo } from '@player/components/MediaShell/browser'
import { isInRoom } from '@player/services/room-session/store'
import { playerStore } from '@player/stores/use-player-store/store'
import { getFollowHref } from '@player/utils/follow-item'

/** Navigates to the page of `uid` when it is an episode or a chapter. */
export const followItem = (uid: string): void => {
  if (isInRoom()) return
  const item = playerStore.getState().queue.items[uid]
  const href = getFollowHref(item, window.location.pathname)
  if (href) void navigateTo(href)
}
