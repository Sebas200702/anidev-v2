/**
 * Per-history-entry scroll positions kept in `sessionStorage`.
 *
 * @module shared/utils/scroll-restore/store
 */

const STORAGE_KEY = 'anidev:scroll-positions'
const MAX_ENTRIES = 100

/** Minimal storage surface the store needs. */
export type ScrollStorage = Pick<Storage, 'getItem' | 'setItem'>

/** History entry as Astro's `ClientRouter` stores it in `history.state`. */
export interface HistoryEntryLike {
  state: { index?: unknown } | null
  url: URL | Location
}

/**
 * Identifies the current history entry: Astro's per-entry `index` plus the
 * path, so a stale index never maps to another page's position.
 */
export const entryKey = ({ state, url }: HistoryEntryLike): string => {
  const index = typeof state?.index === 'number' ? state.index : 0
  return `${index}:${url.pathname}${url.search}`
}

const read = (storage: ScrollStorage): Record<string, number> => {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}')
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, number>)
      : {}
  } catch {
    return {}
  }
}

/** Remembers a position for `key` (oldest entries are dropped past a cap). */
export const saveScroll = (
  storage: ScrollStorage,
  key: string,
  top: number
): void => {
  const positions = read(storage)
  delete positions[key]
  positions[key] = Math.max(0, Math.round(top))
  const keys = Object.keys(positions)
  for (const old of keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES)))
    delete positions[old]
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(positions))
  } catch {
    // Storage full or blocked: restoration is a nicety, never an error.
  }
}

/** Position saved for `key`, or `null` when there is none. */
export const readScroll = (
  storage: ScrollStorage,
  key: string
): number | null => {
  const top = read(storage)[key]
  return typeof top === 'number' && top >= 0 ? top : null
}
