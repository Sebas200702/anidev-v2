/**
 * Saved reading progress of the browser.
 *
 * @module domains/manga/utils/manga-reading-plan/storage
 */
import { collectProgress } from './util'

/** Saved page per chapter id of one manga; empty when storage is blocked. */
export const readProgress = (malId: number): Map<number, number> => {
  try {
    const entries: [string, string | null][] = []
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i)
      if (key) entries.push([key, localStorage.getItem(key)])
    }
    return collectProgress(entries, malId)
  } catch {
    return new Map()
  }
}
