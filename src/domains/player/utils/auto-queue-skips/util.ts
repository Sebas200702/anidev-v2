/**
 * What the viewer took out of the queue, so it does not queue itself again.
 *
 * @module domains/player/utils/auto-queue-skips/util
 * @remarks
 * The page tops the queue up whenever it runs low, which would undo a removal
 * at once. Kept for the tab (`sessionStorage`), so a reload does not either.
 * It only holds back the automatic queue: adding by hand always works.
 */
import type { MediaItem } from '@player/types'

const STORAGE_KEY = 'anidev:player:queue-skips'
/** Oldest entries leave first; no queue shows more than this. */
const MAX_IDS = 2000

interface Skips {
  /** `uid` and `resourceId` of what was removed. */
  ids: string[]
  /** Item that was playing when the viewer cleared what followed. */
  haltedAt?: string
}

const read = (): Skips => {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}')
    return { ...stored, ids: Array.isArray(stored?.ids) ? stored.ids : [] }
  } catch {
    return { ids: [] }
  }
}

const write = (skips: Skips): void => {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(skips))
  } catch {
    // Without storage the queue only forgets the removal.
  }
}

/** The viewer removed `item`: it is not queued by itself again. */
export const skipInAutoQueue = (
  item: Pick<MediaItem, 'uid' | 'resourceId'>
): void => {
  const skips = read()
  const ids = [...new Set([...skips.ids, item.uid, item.resourceId])]
  write({ ...skips, ids: ids.slice(-MAX_IDS) })
}

/** Ids the automatic queue leaves out. */
export const autoQueueSkips = (): readonly string[] => read().ids

/** The viewer cleared what followed `uid`: nothing is added while it plays. */
export const haltAutoQueue = (uid: string): void =>
  write({ ...read(), haltedAt: uid })

/** Whether the queue behind `uid` was cleared by the viewer. */
export const isAutoQueueHalted = (uid: string | undefined): boolean =>
  uid !== undefined && read().haltedAt === uid

/** The viewer took a removal back: it may queue itself again. */
export const unskipInAutoQueue = (
  item: Pick<MediaItem, 'uid' | 'resourceId'>
): void => {
  const skips = read()
  const ids = skips.ids.filter(
    (id) => id !== item.uid && id !== item.resourceId
  )
  write({ ...skips, ids })
}

/** What {@link haltAutoQueue} last recorded, to put it back on Undo. */
export const readAutoQueueHalt = (): string | undefined => read().haltedAt

export const restoreAutoQueueHalt = (uid: string | undefined): void =>
  write({ ...read(), haltedAt: uid })
