/**
 * Builds the episode the TV screen describes. Every catalog read is optional:
 * casting never fails because a fact is missing.
 *
 * @module domains/player/cast/tv-facts/util
 */
import type { SkipSegment } from '@anime/services/skip-times'
import type { TvEpisode } from '@player/cast/protocol'
import type { ReceiverMedia } from '@player/cast/types'
import type { AnimeFacts, TvContext } from './types'

const read = async <T>(
  fetchImpl: typeof fetch,
  url: string
): Promise<T | undefined> => {
  try {
    const response = await fetchImpl(url)
    if (!response.ok) return undefined
    return ((await response.json()) as { data?: T }).data
  } catch {
    return undefined
  }
}

/**
 * The episode as the page already knows it, for the loading screen.
 *
 * @returns `undefined` when the media is not an episode
 */
export function basicTvEpisode(
  media: ReceiverMedia,
  { chips, next }: TvContext
): TvEpisode | undefined {
  if (!media.tv) return undefined
  const { malId, number, durationSeconds, storyboardUrl } = media.tv
  return {
    seriesTitle: media.subtitle ?? media.title,
    episodeNumber: number,
    episodeTitle: media.title,
    durationMinutes: durationSeconds
      ? Math.round(durationSeconds / 60)
      : undefined,
    genres: [],
    artworkUrl: `/media/anime/${malId}/banner`,
    posterUrl: `/media/anime/${malId}/poster/large`,
    storyboardUrl,
    chips: chips.slice(0, 6),
    skips: [],
    next,
  }
}

/** The basic episode completed with the catalog. */
export async function loadTvEpisode(
  media: ReceiverMedia,
  context: TvContext
): Promise<TvEpisode | undefined> {
  const basic = basicTvEpisode(media, context)
  if (!media.tv || !basic) return undefined
  const { malId, number, durationSeconds } = media.tv
  const { fetchImpl = fetch } = context
  const base = `/api/anime/${malId}`
  const [anime, logos, own, skipTimes] = await Promise.all([
    read<AnimeFacts>(fetchImpl, `${base}/full`),
    read<{ url: string }[]>(fetchImpl, `${base}/media?type=clearlogo&limit=1`),
    read<{ imageUrl?: string | null }>(fetchImpl, `${base}/episodes/${number}`),
    durationSeconds
      ? read<{ segments: SkipSegment[] }>(
          fetchImpl,
          `${base}/episodes/${number}/skip-times?duration=${durationSeconds}`
        )
      : undefined,
  ])
  return {
    ...basic,
    seriesTitle: anime?.title ?? basic.seriesTitle,
    score: anime?.score ?? undefined,
    year: anime?.year ?? undefined,
    genres: (anime?.genres ?? []).slice(0, 6).map(({ name }) => name),
    synopsis: anime?.synopsis?.slice(0, 600) || undefined,
    logoUrl: logos?.[0]?.url,
    thumbnailUrl: own?.imageUrl || undefined,
    skips: (skipTimes?.segments ?? []).slice(0, 8).map((segment) => ({
      label: `Skip ${segment.kind.toLowerCase()}`,
      start: segment.startSeconds,
      end: segment.endSeconds,
    })),
  }
}
