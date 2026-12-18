/**
 * Safe storage access for player preferences (`localStorage`, shared by every
 * tab) and the queue snapshot (`sessionStorage`, private to each tab).
 *
 * @module domains/player/services/persistence/service
 * @remarks
 * The queue lives in `sessionStorage` so two tabs never overwrite each
 * other's queue; a brand new tab starts empty. Every access is wrapped in try/catch: storage can be missing (SSR), blocked
 * (private mode) or full. Failures degrade to defaults and never throw.
 */
import {
  DEFAULT_PREFS,
  PREFS_STORAGE_KEY,
  QUEUE_STORAGE_KEY,
} from '@player/constants'
import type { PlayerPrefs, QueueState } from '@player/types'
import { migrateLegacyOrigins, readPageDockItem } from './origins'
import { sanitizePrefs } from './prefs'
import { createSnapshot, parseSnapshot, type QueueSnapshot } from './snapshot'

/** Where the music engine kept its own choices. */
const MUSIC_PREFS_KEY = 'anidev:player:music-prefs'

const readJson = (storage: () => Storage, key: string): unknown => {
  try {
    const raw = storage().getItem(key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

const writeJson = (
  storage: () => Storage,
  key: string,
  value: unknown
): void => {
  try {
    storage().setItem(key, JSON.stringify(value))
  } catch {
    // Quota or blocked storage: persistence is best effort.
  }
}

const forget = (storage: () => Storage, key: string): void => {
  try {
    storage().removeItem(key)
  } catch {
    // Blocked storage has nothing to forget.
  }
}

/** "Same volume for every song", before the normalizer became global. */
const readLegacyNormalize = (): unknown => {
  const music = readJson(() => localStorage, MUSIC_PREFS_KEY)
  return typeof music === 'object' && music !== null
    ? (music as Record<string, unknown>).normalize
    : undefined
}

/** Reads stored prefs, falling back to defaults field by field. */
export const readPrefs = (): PlayerPrefs => {
  const stored = readJson(() => localStorage, PREFS_STORAGE_KEY)
  const legacy = readLegacyNormalize()
  return stored === undefined && legacy === undefined
    ? DEFAULT_PREFS
    : sanitizePrefs(stored, legacy)
}

/**
 * Moves "Same volume for every song" to the global normalizer, once: the
 * choice is stored with the other audio preferences and forgotten here.
 */
export const migrateLegacyNormalize = (): void => {
  if (readLegacyNormalize() === undefined) return
  writePrefs(readPrefs())
  const { normalize: _moved, ...music } = readJson(
    () => localStorage,
    MUSIC_PREFS_KEY
  ) as Record<string, unknown>
  writeJson(() => localStorage, MUSIC_PREFS_KEY, music)
}

/** Whether choices are kept for each title (language and the like). */
export const isRememberingTitles = (): boolean =>
  readPrefs().controls.isRemembered

/** Stores `prefs`. */
export const writePrefs = (prefs: PlayerPrefs): void =>
  writeJson(() => localStorage, PREFS_STORAGE_KEY, prefs)

/** Reads the stored queue snapshot, or `undefined` if absent or invalid. */
export const readQueueSnapshot = (): QueueSnapshot | undefined => {
  const snapshot = parseSnapshot(
    readJson(() => sessionStorage, QUEUE_STORAGE_KEY) ??
      // Only there when the viewer keeps the queue after closing.
      readJson(() => localStorage, QUEUE_STORAGE_KEY)
  )
  return snapshot && migrateLegacyOrigins(snapshot, readPageDockItem())
}

/** Stores `queue` with the current playback `position` (seconds). */
export const writeQueueSnapshot = (
  queue: QueueState,
  position: number,
  isKept = false
): void => {
  const snapshot = createSnapshot(queue, position)
  writeJson(() => sessionStorage, QUEUE_STORAGE_KEY, snapshot)
  if (isKept) writeJson(() => localStorage, QUEUE_STORAGE_KEY, snapshot)
  else forget(() => localStorage, QUEUE_STORAGE_KEY)
}
