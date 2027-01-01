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

export async function loadTvEpisode(
  media: ReceiverMedia,
  { fetchImpl = fetch, chips, next }: TvContext
): Promise<TvEpisode | undefined> {
  if (!media.tv) return undefined
  const { malId, number, durationSeconds, storyboardUrl } = media.tv
  const base = `/api/anime/${malId}`
  const [anime, logos, skipTimes] = await Promise.all([
    read<AnimeFacts>(fetchImpl, `${base}/full`),
    read<{ url: string }[]>(fetchImpl, `${base}/media?type=clearlogo&limit=1`),
    durationSeconds
      ? read<{ segments: SkipSegment[] }>(
          fetchImpl,
          `${base}/episodes/${number}/skip-times?duration=${durationSeconds}`
        )
      : undefined,
  ])
  return {
    seriesTitle: anime?.title ?? media.subtitle ?? media.title,
    episodeNumber: number,
    episodeTitle: media.title,
    score: anime?.score ?? undefined,
    year: anime?.year ?? undefined,
    durationMinutes: durationSeconds
      ? Math.round(durationSeconds / 60)
      : undefined,
    genres: (anime?.genres ?? []).slice(0, 6).map(({ name }) => name),
    synopsis: anime?.synopsis?.slice(0, 600) || undefined,
    artworkUrl: `/media/anime/${malId}/banner`,
    posterUrl: `/media/anime/${malId}/poster/large`,
    logoUrl: logos?.[0]?.url,
    storyboardUrl,
    chips: chips.slice(0, 6),
    skips: (skipTimes?.segments ?? []).slice(0, 8).map((segment) => ({
      label: `Skip ${segment.kind.toLowerCase()}`,
      start: segment.startSeconds,
      end: segment.endSeconds,
    })),
    next,
  }
}
