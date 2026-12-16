/**
 * Concurrent loader behind the episode watch page.
 *
 * @module domains/anime/services/anime-episodes/page-loader
 * @remarks
 * Episode, anime details and the episode window start together. Baseline
 * semantics are kept: an episode failure or a missing anime is `not-found`;
 * any other details/window failure surfaces as an error.
 */
import { AnimeNotFoundError } from '@anime/errors'
import { animeService } from '@anime/services/anime'
import { animeFullService } from '@anime/services/anime-full'
import type { AnimeEpisodeDetail, AnimeFullDetails } from '@anime/types'
import { animeEpisodesService } from './service'

const EPISODE_PAGE_SIZE = 100
const EPISODES_BEFORE = 3
const EPISODES_AFTER = 100

type EpisodeListItem = Awaited<
  ReturnType<typeof animeEpisodesService.getEpisodes>
>['value']['list'][number]

/** Input of {@link loadEpisodePage}. */
export interface EpisodePageInput {
  malId: number
  episodeNumber: number
}

/** Result of {@link loadEpisodePage}. */
export type EpisodePageResult =
  | { kind: 'not-found' }
  | {
      kind: 'ok'
      episode: AnimeEpisodeDetail
      anime: Awaited<ReturnType<typeof animeService.getAnimeDetails>>['value']
      /** Score, studio, format…; `null` when its load failed (the page still renders). */
      full: AnimeFullDetails | null
      episodeWindow: { list: EpisodeListItem[]; total: number }
    }

/** Episodes around the current one: a few before, a queue page after. */
const loadEpisodeWindow = async ({
  malId,
  episodeNumber,
}: EpisodePageInput) => {
  const firstPage = Math.max(
    1,
    Math.floor((episodeNumber - EPISODES_BEFORE - 1) / EPISODE_PAGE_SIZE) + 1
  )
  const lastPage =
    Math.floor((episodeNumber + EPISODES_AFTER - 1) / EPISODE_PAGE_SIZE) + 1
  const pages = await Promise.all(
    Array.from({ length: lastPage - firstPage + 1 }, (_, index) =>
      animeEpisodesService.getEpisodes({
        malId,
        page: firstPage + index,
        limit: EPISODE_PAGE_SIZE,
      })
    )
  )
  const list = pages
    .flatMap(({ value }) => value.list)
    .filter(
      ({ number }) =>
        number >= episodeNumber - EPISODES_BEFORE &&
        number <= episodeNumber + EPISODES_AFTER
    )
  return { list, total: pages[0]?.value.total ?? list.length }
}

/**
 * Loads everything the episode page needs, concurrently.
 *
 * @param input - Validated MAL id and episode number.
 * @returns `not-found` when the episode or anime is missing, else the data.
 * @throws Any non-"not found" failure of details or the episode window.
 */
export const loadEpisodePage = async (
  input: EpisodePageInput
): Promise<EpisodePageResult> => {
  const { malId, episodeNumber } = input
  const [episodeOutcome, detailsOutcome, windowOutcome, fullOutcome] =
    await Promise.allSettled([
      animeEpisodesService.getEpisodeForPage(malId, episodeNumber),
      animeService.getAnimeDetails(malId),
      loadEpisodeWindow(input),
      animeFullService.getAnimeFullByMalId(malId),
    ])
  if (episodeOutcome.status === 'rejected') return { kind: 'not-found' }
  if (detailsOutcome.status === 'rejected') {
    if (detailsOutcome.reason instanceof AnimeNotFoundError) {
      return { kind: 'not-found' }
    }
    throw detailsOutcome.reason
  }
  if (windowOutcome.status === 'rejected') throw windowOutcome.reason
  return {
    kind: 'ok',
    episode: episodeOutcome.value.value,
    anime: detailsOutcome.value.value,
    full: fullOutcome.status === 'fulfilled' ? fullOutcome.value.value : null,
    episodeWindow: windowOutcome.value,
  }
}
