/**
 * Sanitizes a queue snapshot written before `item.origin` existed.
 *
 * @module domains/player/services/persistence/origins
 * @remarks
 * Legacy snapshots cannot tell what the user queued from what the player
 * queued, so a missing origin stays "user": nothing of the current context
 * is dropped. Only the obviously stale leftovers go: queued episodes or
 * chapters whose context differs from both the current item's and the page
 * dock's. They are stamped `auto` and the regular context purge removes them.
 */
import { getContextKey, purgeStaleContext } from '@player/services/queue'
import type { MediaItem, QueueState } from '@player/types'
import { parseDockItem } from '@player/utils/dock-item'
import type { QueueSnapshot } from './snapshot'

/** Item of the page's dock at hydrate time, when running in a browser. */
export const readPageDockItem = (): MediaItem | null =>
  typeof document === 'undefined'
    ? null
    : parseDockItem(
        document.querySelector<HTMLElement>('[data-player-dock]')?.dataset.item
      )

const sanitizeLegacy = (queue: QueueState, page: MediaItem | null) => {
  const current = queue.items[queue.playOrder[queue.cursor] ?? '']
  if (!current) return queue
  const kept = new Set([getContextKey(current)])
  if (page) kept.add(getContextKey(page))
  const items = Object.fromEntries(
    Object.entries(queue.items).map(([uid, item]) => {
      const isStale =
        item.origin === undefined &&
        (item.kind === 'episode' || item.kind === 'manga') &&
        !kept.has(getContextKey(item))
      return [uid, isStale ? { ...item, origin: 'auto' as const } : item]
    })
  )
  return purgeStaleContext({ ...queue, items }, undefined)
}

/**
 * Returns `snapshot` with its stale legacy leftovers dropped; snapshots that
 * already carry origins are untouched.
 *
 * @param page - Item of the page dock, whose context is never dropped
 */
export const migrateLegacyOrigins = (
  snapshot: QueueSnapshot,
  page: MediaItem | null = null
): QueueSnapshot =>
  snapshot.origins
    ? snapshot
    : {
        ...snapshot,
        queue: sanitizeLegacy(snapshot.queue, page),
        origins: true,
      }
