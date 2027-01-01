/**
 * How many parts each history entry had loaded, to load them again on Back.
 *
 * @module shared/components/list-feed/memory
 */
import { entryKey, readScroll } from '@utils/scroll-restore'

const currentKey = () => entryKey({ state: history.state, url: location })

const keyOf = (feed: string): string => `list-feed:${feed}:${currentKey()}`

/** Where this history entry was left, or `null`. */
export const readTop = (): number | null => {
  try {
    return readScroll(sessionStorage, currentKey())
  } catch {
    return null
  }
}

export const readParts = (feed: string): number => {
  try {
    return Number(sessionStorage.getItem(keyOf(feed))) || 0
  } catch {
    return 0
  }
}

export const saveParts = (feed: string, parts: number): void => {
  try {
    sessionStorage.setItem(keyOf(feed), String(parts))
  } catch {
    // Blocked storage: Back shows the first part again.
  }
}
