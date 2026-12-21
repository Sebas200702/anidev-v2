/**
 * Local watch progress for viewers without an account.
 *
 * @module domains/player/engines/episode/progress/local
 * @remarks
 * A bounded `localStorage` map keyed by anime and episode number, one per
 * account (guest when signed out; see `storage-scope`), behind
 * try/catch; every write re-reads the map first and changes one entry, so
 * tabs do not drop each other's entries: storage can be blocked, full or corrupt, and playback must never
 * notice.
 */
import { LOCAL_PROGRESS_CAP, LOCAL_PROGRESS_KEY } from '@player/constants'
import {
  currentScopedKey,
  migrateLegacyProgress,
} from '@player/utils/storage-scope'

/** One stored position. */
export interface LocalProgress {
  seconds: number
  duration: number
  updatedAt: number
}

type ProgressMap = Record<string, LocalProgress>

const keyOf = (malId: number, number: number) => `${malId}:${number}`

const readMap = (): ProgressMap => {
  try {
    migrateLegacyProgress()
    const parsed: unknown = JSON.parse(
      localStorage.getItem(currentScopedKey(LOCAL_PROGRESS_KEY)) ?? '{}'
    )
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as ProgressMap)
      : {}
  } catch {
    return {}
  }
}

/** Stored progress of an episode, or `undefined`. */
export const readLocalProgress = (
  malId: number,
  number: number
): LocalProgress | undefined => {
  const entry = readMap()[keyOf(malId, number)]
  return typeof entry?.seconds === 'number' ? entry : undefined
}

/** Stores a position; keeps only the newest {@link LOCAL_PROGRESS_CAP}. */
export const writeLocalProgress = (
  malId: number,
  number: number,
  seconds: number,
  duration: number,
  now = Date.now()
): void => {
  try {
    // Re-read right before writing: another tab may have saved since.
    const map = readMap()
    map[keyOf(malId, number)] = {
      seconds: Math.floor(seconds),
      duration: Math.floor(duration),
      updatedAt: now,
    }
    const newest = Object.entries(map)
      .toSorted(([, a], [, b]) => b.updatedAt - a.updatedAt)
      .slice(0, LOCAL_PROGRESS_CAP)
    localStorage.setItem(
      currentScopedKey(LOCAL_PROGRESS_KEY),
      JSON.stringify(Object.fromEntries(newest))
    )
  } catch {
    // Best effort.
  }
}
