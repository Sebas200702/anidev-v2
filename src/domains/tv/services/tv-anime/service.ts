/**
 * Loads the TV page of an anime.
 *
 * @module domains/tv/services/tv-anime/service
 */
import { AnimeNotFoundError } from '@anime/errors'
import { animeService } from '@anime/services/anime'
import { animeBackdropService } from '@anime/services/anime-backdrop'
import { animeEpisodesService } from '@anime/services/anime-episodes'
import type { AnimeEpisodeItem } from '@anime/types'

/** Episodes drawn at once: a long series is split in ranges. */
export const TV_EPISODES_PAGE = 24

type AnimeDetails = Awaited<
  ReturnType<typeof animeService.getAnimeDetails>
>['value']

export type TvAnimeResult =
  | { kind: 'not-found' }
  | {
      kind: 'ok'
      anime: AnimeDetails
      backdropUrl: string | undefined
      episodes: { list: AnimeEpisodeItem[]; total: number }
      /** Page of episodes actually loaded. */
      page: number
      pageCount: number
    }

export const tvAnimeService = {
  /**
   * The anime, its backdrop and one range of episodes.
   *
   * @param malId - MAL id of the anime
   * @param page - Range of episodes, from 1; past the end gives the last one
   * @throws {InfraError} When the catalog cannot be read
   */
  async getAnime(malId: number, page = 1): Promise<TvAnimeResult> {
    const getPage = (wanted: number) =>
      animeEpisodesService.getEpisodes({
        malId,
        page: wanted,
        limit: TV_EPISODES_PAGE,
      })
    try {
      const [details, backdropUrl, first] = await Promise.all([
        animeService.getAnimeDetails(malId),
        animeBackdropService.getBackdropUrl([malId]),
        getPage(page),
      ])
      const { total } = first.value
      const pageCount = Math.max(1, Math.ceil(total / TV_EPISODES_PAGE))
      const isPastEnd = page > pageCount
      const episodes = isPastEnd ? await getPage(pageCount) : first
      return {
        kind: 'ok',
        anime: details.value,
        backdropUrl,
        episodes: episodes.value,
        page: isPastEnd ? pageCount : page,
        pageCount,
      }
    } catch (error) {
      if (error instanceof AnimeNotFoundError) return { kind: 'not-found' }
      throw error
    }
  },
}
