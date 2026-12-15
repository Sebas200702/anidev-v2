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
 * The page is on its way to the current episode's or chapter's page (the
 * queue advanced within the work). Tracks are left out: a song card played
 * on a track page stays the mini-player until its page opens.
 */
export const isQueueFollowing = (): boolean => {
  const state = playerStore.getState()
  const uid = getCurrentUid(state.queue)
  const kind = uid === undefined ? undefined : state.queue.items[uid]?.kind
  return (
    (kind === 'episode' || kind === 'manga') &&
    getStoreHref(state) !== undefined
  )
}

/** Subscribes the follow rule to the store; returns the unsubscribe. */
export const startQueueFollow = (
  navigate: (href: string) => unknown = navigateLazily
): (() => void) =>
  playerStore.subscribe((state, previous) => {
    if (getCurrentUid(state.queue) === getCurrentUid(previous.queue)) return
    const href = getStoreHref(state)
    if (href) void navigate(href)
  })
