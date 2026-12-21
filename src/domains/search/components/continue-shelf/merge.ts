/**
 * Merges account and device entries into the list of cards.
 *
 * @module domains/search/components/continue-shelf/merge
 */
import { FINISHED_SHARE } from './constants'
import type { ContinueItem } from './types'

/** Done share of an entry, 0 to 1. */
export const getItemShare = (item: ContinueItem): number => {
  if (item.kind === 'anime') {
    const length = item.durationSeconds ?? 0
    return length > 0 ? item.progressSeconds / length : 0
  }
  return item.pageCount > 0 ? (item.page + 1) / item.pageCount : 0
}

/** `true` once the episode or chapter is (nearly) done. */
export const isFinished = (item: ContinueItem): boolean =>
  getItemShare(item) >= FINISHED_SHARE

const keyOf = (item: ContinueItem): string =>
  item.kind === 'anime' ? `anime:${item.animeId}` : `manga:${item.mangaId}`

const timeOf = (item: ContinueItem): number => {
  const time = Date.parse(item.updatedAt)
  return Number.isNaN(time) ? 0 : time
}

/**
 * One entry per title, the newest (the first listed on a tie); a title whose
 * newest entry is finished is dropped. Newest first, at most `limit`.
 */
export const mergeContinueItems = (
  items: readonly ContinueItem[],
  limit: number
): ContinueItem[] => {
  const newest = new Map<string, ContinueItem>()
  for (const item of items) {
    const current = newest.get(keyOf(item))
    if (!current || timeOf(item) > timeOf(current))
      newest.set(keyOf(item), item)
  }
  return [...newest.values()]
    .filter((item) => !isFinished(item))
    .toSorted((a, b) => timeOf(b) - timeOf(a))
    .slice(0, limit)
}
