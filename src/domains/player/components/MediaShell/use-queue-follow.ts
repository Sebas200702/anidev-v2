/**
 * Keeps the page in step with a store-level advance (media keys).
 *
 * @module domains/player/components/MediaShell/use-queue-follow
 * @remarks
 * `next`/`previous` from the Media Session change the current item without
 * touching the page, which would leave the user on episode 2 with episode 3
 * playing in the mini-player. When the new item is an episode or chapter of
 * the work the page's dock shows, the page follows it; a track page follows
 * the next track the same way, so the layer stays docked when the queue
 * advances. Items without a page (trailers), other works and pages without a
 * dock never navigate.
 */
import { isInRoom } from '@player/services/room-session/store'
import { playerStore } from '@player/stores/use-player-store/store'
import { getCurrentUid } from '@player/services/queue'
import { parseDockItem } from '@player/utils/dock-item'
import { getFollowHref } from '@player/utils/follow-item'

/** Loaded on demand: Astro's client router only exists in the browser bundle. */
const navigateLazily = (href: string) =>
  import('./browser').then((module) => module.navigateTo(href))

const readDockItem = () =>
  parseDockItem(
    document.querySelector<HTMLElement>('[data-player-dock]')?.dataset.item
  )

/** Page the current item calls for, per {@link getFollowHref}. */
const getStoreHref = (state = playerStore.getState()): string | undefined => {
  if (isInRoom()) return undefined
  const uid = getCurrentUid(state.queue)
  return getFollowHref(
    uid === undefined ? undefined : state.queue.items[uid],
    window.location.pathname,
    readDockItem()
  )
}

/**
 * Whether the follow rule already navigates to `href` for the current item.
 * Explicit navigations after a `next` check this so the URL is requested once.
 */
export const willQueueFollow = (href: string): boolean =>
  getStoreHref() === href

/**
 * The page is on its way to the current item's player page: the queue
 * advanced within the work (episode, chapter) or to the next track on a
 * track page (next, crossfade). Going from one player page to another keeps
 * the layer docked; it never detours through the mini-player.
 */
export const isQueueFollowing = (): boolean => getStoreHref() !== undefined

/** Subscribes the follow rule to the store; returns the unsubscribe. */
export const startQueueFollow = (
  navigate: (href: string) => unknown = navigateLazily
): (() => void) =>
  playerStore.subscribe((state, previous) => {
    if (getCurrentUid(state.queue) === getCurrentUid(previous.queue)) return
    const href = getStoreHref(state)
    if (href) void navigate(href)
  })
