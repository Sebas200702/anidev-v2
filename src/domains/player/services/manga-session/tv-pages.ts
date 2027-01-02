/**
 * The pages the TV shows and the ones it fetches ahead, by the reading mode.
 *
 * @module domains/player/services/manga-session/tv-pages
 */
import { buildSpreads, isWidePage } from '@player/engines/manga/reading'
import type { MangaSessionState } from './types'

/** Pages fetched before they are asked for. */
const AHEAD = 3

export const tvPages = (state: MangaSessionState) => {
  const { position, pages, reading, isNarrow } = state
  // The layout or the direction: either one makes it a strip.
  const isVertical =
    reading.mode === 'vertical' || reading.direction === 'vertical'
  const isDouble = !isVertical && !isNarrow && reading.mode === 'double'
  const current = pages[position]
  const after = pages[position + 1]
  const spread = isDouble
    ? buildSpreads(pages).find((one) => one.includes(current?.index ?? -1))
    : undefined
  // Outside double mode the TV's own "two pages" may still pair them.
  const isPaired = isDouble
    ? (spread?.length ?? 0) > 1
    : !isVertical && !!current && !isWidePage(current)
  const shown = isDouble && isPaired ? 2 : 1
  const from = position + shown
  return {
    isDouble,
    isVertical,
    pageUrl: current?.url,
    spreadUrl: isPaired ? after?.url : undefined,
    ahead: pages.slice(from, from + AHEAD).map(({ url }) => url),
  }
}
