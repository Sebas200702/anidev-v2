/**
 * Summary of a franchise watch order for the result page (S26).
 *
 * @module domains/search/components/image-search-page/summarize-watch-order
 */
import type { ImageSearchWatchEntry } from '@search/schemas/image-search-schema'

/** TV entries as rows; everything else behind one disclosure line. */
export type WatchOrderSummary = {
  main: ImageSearchWatchEntry[]
  extras: ImageSearchWatchEntry[]
  /** `+11 movies & OVAs`; `null` when nothing is collapsed. */
  extrasLabel: string | null
}

const plural = (count: number, one: string, many: string) =>
  count === 1 ? one : many

function labelExtras(extras: ImageSearchWatchEntry[]): string | null {
  if (extras.length === 0) return null
  const movies = extras.filter((e) => e.type === 'Movie').length
  const count = extras.length
  if (movies === count) return `+${count} ${plural(count, 'movie', 'movies')}`
  if (movies === 0)
    return `+${count} ${plural(count, 'OVA / special', 'OVAs & specials')}`
  return `+${count} movies & OVAs`
}

/**
 * Splits the chronological watch order into the main series (type `TV`) and
 * the collapsed rest. Without any TV entry every entry stays a row.
 */
export function summarizeWatchOrder(
  watchOrder: readonly ImageSearchWatchEntry[]
): WatchOrderSummary {
  const main = watchOrder.filter((e) => e.type === 'TV')
  if (main.length === 0) {
    return { main: [...watchOrder], extras: [], extrasLabel: null }
  }
  const extras = watchOrder.filter((e) => e.type !== 'TV')
  return { main, extras, extrasLabel: labelExtras(extras) }
}
