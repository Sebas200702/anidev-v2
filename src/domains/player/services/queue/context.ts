/**
 * Playback context of a queue item and the purge that follows a context
 * change.
 *
 * @module domains/player/services/queue/context
 * @remarks
 * Playing something from another context means what played before no longer
 * exists: the old current item and every item the player queued by itself
 * (`origin: 'auto'`, upcoming episodes or chapters) for that context go away.
 * Items the user added (no origin, or `'user'`) stay. Pure and deterministic,
 * so a party server running the reducer reaches the same state.
 */
import type { MediaItem, QueueState } from '@player/types'
import { getCurrentUid, pruneItems } from './helpers'

/**
 * Context an item belongs to: every episode of an anime shares one, every
 * chapter of a manga shares one, any other item is its own context.
 */
export const getContextKey = (item: MediaItem): string => {
  if (item.kind === 'episode') return `anime:${item.payload.malId}`
  if (item.kind === 'manga') return `manga:${item.payload.mangaId}`
  return item.resourceId
}

/** Marks `item` as queued by the player itself (upcoming episode or chapter). */
export const markAuto = <T extends MediaItem>(item: T): T => ({
  ...item,
  origin: 'auto',
})

/**
 * Whether `item` belongs to the automatic row: the episodes and chapters the
 * player lined up, which follow their own order once the viewer's row is done.
 */
export const isInAutoRow = (item: MediaItem | undefined): boolean =>
  item?.origin === 'auto' && (item.kind === 'episode' || item.kind === 'manga')

/**
 * Removes the old context from the queue: `previousUid` (the item that was
 * current before) and the auto-queued items of any context other than the
 * current one. The automatic row only gives way to another series.
 * Returns the same state when there is nothing to drop.
 */
export const purgeStaleContext = (
  state: QueueState,
  previousUid: string | undefined
): QueueState => {
  const currentUid = getCurrentUid(state)
  const current = currentUid === undefined ? undefined : state.items[currentUid]
  if (!current) return state
  const key = getContextKey(current)
  const startsOrder = current.kind === 'episode' || current.kind === 'manga'
  const stale = new Set(
    state.order.filter((uid) => {
      const item = state.items[uid]
      if (!item || getContextKey(item) === key) return false
      if (uid === previousUid) return true
      // A song or a trailer in between leaves the order of a series waiting.
      return item.origin === 'auto' && (startsOrder || !isInAutoRow(item))
    })
  )
  return dropItems(state, stale)
}

/**
 * Drops the chapters the player lined up after the previous one of the same
 * manga, once the viewer jumped to a chapter that was not among them: they
 * would follow the new chapter and skip the ones in between. The page lines up
 * the right ones again.
 */
export const dropOutrunChapters = (state: QueueState): QueueState => {
  const current = state.items[getCurrentUid(state) ?? '']
  if (current?.kind !== 'manga') return state
  const key = getContextKey(current)
  const upcoming = state.playOrder.slice(state.cursor + 1)
  return dropItems(
    state,
    new Set(
      upcoming.filter((uid) => {
        const item = state.items[uid]
        return item?.origin === 'auto' && getContextKey(item) === key
      })
    )
  )
}

/** Removes `stale` (never the current item) from every list of the queue. */
const dropItems = (state: QueueState, stale: Set<string>): QueueState => {
  if (stale.size === 0) return state
  const currentUid = getCurrentUid(state)
  const isKept = (uid: string) => !stale.has(uid)
  const playOrder = state.playOrder.filter(isKept)
  return pruneItems({
    ...state,
    order: state.order.filter(isKept),
    playOrder,
    history: state.history.filter(isKept),
    cursor: playOrder.indexOf(currentUid as string),
  })
}
