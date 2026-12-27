/**
 * Queue snapshot shape and validation.
 *
 * @module domains/player/services/persistence/snapshot
 * @remarks
 * Items are serializable DTOs without signed stream URLs, so a snapshot never
 * holds a link that can expire; engines resolve sources again on restore.
 */
import { toStoredArtwork } from '@utils/media-revision'
import { QUEUE_SNAPSHOT_VERSION } from '@player/constants'
import type { QueueState } from '@player/types'

/** Persisted queue plus the playback position of the current item. */
export interface QueueSnapshot {
  version: typeof QUEUE_SNAPSHOT_VERSION
  queue: QueueState
  position: number
  /** Written by versions that stamp `item.origin`; absent in older snapshots. */
  origins?: true
}

/** Captures `queue` and `position` for storage. */
export const createSnapshot = (
  queue: QueueState,
  position: number
): QueueSnapshot => ({
  version: QUEUE_SNAPSHOT_VERSION,
  queue: {
    ...queue,
    items: toStoredArtwork(queue.items),
    restartNonce: 0,
  },
  position,
  origins: true,
})

const isStringList = (value: unknown, items: Record<string, unknown>) =>
  Array.isArray(value) &&
  value.every((uid) => typeof uid === 'string' && uid in items)

/** Returns the snapshot when `value` is structurally valid, else `undefined`. */
export const parseSnapshot = (value: unknown): QueueSnapshot | undefined => {
  if (typeof value !== 'object' || value === null) return undefined
  const { version, queue, position, origins } = value as Partial<QueueSnapshot>
  if (version !== QUEUE_SNAPSHOT_VERSION || typeof position !== 'number') {
    return undefined
  }
  if (typeof queue !== 'object' || queue === null) return undefined
  const { items, order, playOrder, history, cursor, repeat, shuffle } = queue
  if (typeof items !== 'object' || items === null) return undefined
  const isValid =
    isStringList(order, items) &&
    isStringList(playOrder, items) &&
    isStringList(history, items) &&
    playOrder.length === order.length &&
    Number.isInteger(cursor) &&
    cursor >= -1 &&
    cursor < playOrder.length &&
    (cursor === -1) === (playOrder.length === 0) &&
    ['off', 'all', 'one'].includes(repeat) &&
    typeof shuffle?.enabled === 'boolean' &&
    typeof shuffle.seed === 'number'
  return isValid ? { version, queue, position, origins } : undefined
}
