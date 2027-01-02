/**
 * Reads the episodes or chapters after one.
 *
 * @module domains/party/session/following
 */
import type { PartyQueueItem } from '@party/schemas'
import type { MediaItem } from '@player/types'
import { pickNextChaptersToEnqueue } from '@player/utils/next-chapter'
import {
  fetchEpisodesAfter,
  pickUpcomingEpisodesToEnqueue,
} from '@player/utils/next-episode'

/** Highest queued episode of the anime, so the next page starts after it. */
const lastEpisode = (
  malId: number,
  number: number,
  queued: readonly PartyQueueItem[]
) =>
  queued.reduce(
    (last, { kind, payload }) =>
      kind === 'episode' && payload.malId === malId
        ? Math.max(last, Number(payload.number) || 0)
        : last,
    number
  )

/**
 * @returns What follows `current` and is not queued yet; nothing when it is the
 * last one or the request failed
 */
export const fetchFollowing = async (
  current: MediaItem,
  queued: readonly PartyQueueItem[]
): Promise<MediaItem[]> => {
  if (current.kind === 'episode') {
    const { malId, number } = current.payload
    const after = lastEpisode(malId, number, queued)
    const { episodes } = await fetchEpisodesAfter(malId, after)
    return pickUpcomingEpisodesToEnqueue({
      isEnabled: true,
      current,
      upcoming: episodes,
      order: queued.map(({ uid }) => uid),
    })
  }
  if (current.kind !== 'manga') return []
  const { ApiMangaSource } = await import('@player/manga-sources/api')
  const { mangaId, language } = current.payload
  const chapters = await new ApiMangaSource().listReadingOrder(
    mangaId,
    language
  )
  return pickNextChaptersToEnqueue({
    current,
    chapters,
    queuedResourceIds: queued.map(({ resourceId }) => resourceId),
  })
}
