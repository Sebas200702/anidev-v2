/**
 * Upcoming-episodes queue rule.
 *
 * @module domains/player/utils/next-episode/upcoming
 * @remarks
 * The episode page lists the episodes after the current one on its dock
 * (`data-upcoming`, a compact JSON list); the shell queues them behind the
 * playing episode. The rule is pure so it runs without the DOM.
 */
import type { EpisodeItem, MediaItem } from '@player/types'
import { UPCOMING_EPISODES_LIMIT } from './constants'
import { createNextEpisodeItem } from './util'

/** One upcoming episode as the page knows it. */
export interface UpcomingEpisode {
  number: number
  title?: string
  imageUrl?: string
}

/** Reads `data-upcoming`; malformed entries and JSON are dropped. */
export const readUpcomingEpisodes = (
  dataset: DOMStringMap | undefined
): UpcomingEpisode[] => {
  if (!dataset?.upcoming) return []
  try {
    const parsed: unknown = JSON.parse(dataset.upcoming)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((entry) => Number.isInteger(entry?.n) && entry.n > 0)
      .map((entry) => ({
        number: entry.n as number,
        title: typeof entry.t === 'string' ? entry.t : undefined,
        imageUrl: typeof entry.i === 'string' ? entry.i : undefined,
      }))
  } catch {
    return []
  }
}

/** Inputs of {@link pickUpcomingEpisodesToEnqueue}. */
export interface UpcomingEnqueueInput {
  /** `prefs.queue.autoNext` has `episode`. */
  isEnabled: boolean
  current: MediaItem | undefined
  upcoming: readonly UpcomingEpisode[]
  /** Uids in the user's queue order. */
  order: readonly string[]
  /** Anime (`malId`) of the page the list comes from. */
  pageMalId?: number
  limit?: number
}

/**
 * @returns The episodes to queue after `current`, in order; empty when the
 * preference is off, the current item is not an episode, it belongs to
 * another anime than the page, or nothing new follows
 */
export const pickUpcomingEpisodesToEnqueue = ({
  isEnabled,
  current,
  upcoming,
  order,
  pageMalId,
  limit = UPCOMING_EPISODES_LIMIT,
}: UpcomingEnqueueInput): EpisodeItem[] => {
  if (!isEnabled || current?.kind !== 'episode') return []
  if (pageMalId !== undefined && current.payload.malId !== pageMalId) return []
  const queued = new Set(order)
  return [...upcoming]
    .toSorted((a, b) => a.number - b.number)
    .filter((entry) => entry.number > current.payload.number)
    .map((entry) =>
      createNextEpisodeItem(current, entry.number, entry.title, entry.imageUrl)
    )
    .filter((item) => !queued.has(item.uid))
    .slice(0, limit)
}
