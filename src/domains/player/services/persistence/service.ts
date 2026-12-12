/**
 * Safe `localStorage` access for player preferences and the queue snapshot.
 *
 * @module domains/player/services/persistence/service
 * @remarks
 * Every access is wrapped in try/catch: storage can be missing (SSR), blocked
 * (private mode) or full. Failures degrade to defaults and never throw.
 */
import {
  DEFAULT_PREFS,
  PREFS_STORAGE_KEY,
  QUEUE_STORAGE_KEY,
} from '@player/constants'
import type { PlayerPrefs, QueueState } from '@player/types'
import { sanitizePrefs } from './prefs'
import { createSnapshot, parseSnapshot, type QueueSnapshot } from './snapshot'

const readJson = (key: string): unknown => {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

const writeJson = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Quota or blocked storage: persistence is best effort.
  }
}

/** Reads stored prefs, falling back to defaults field by field. */
export const readPrefs = (): PlayerPrefs => {
  const stored = readJson(PREFS_STORAGE_KEY)
  return stored === undefined ? DEFAULT_PREFS : sanitizePrefs(stored)
}

/** Stores `prefs`. */
export const writePrefs = (prefs: PlayerPrefs): void =>
  writeJson(PREFS_STORAGE_KEY, prefs)

/** Reads the stored queue snapshot, or `undefined` if absent or invalid. */
export const readQueueSnapshot = (): QueueSnapshot | undefined =>
  parseSnapshot(readJson(QUEUE_STORAGE_KEY))

/** Stores `queue` with the current playback `position` (seconds). */
export const writeQueueSnapshot = (queue: QueueState, position: number): void =>
  writeJson(QUEUE_STORAGE_KEY, createSnapshot(queue, position))
