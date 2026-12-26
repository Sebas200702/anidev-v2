/**
 * Application service for the anime episode catalog.
 *
 * @module domains/anime/services/anime-episodes/service
 */
import { PRIMARY_SOURCE_WAIT_MS } from '@anime/constants'
import {
  type AnimeEpisodesPage,
  animeEpisodesCache,
} from '@anime/cache/anime-episodes'
import type { EpisodesPageInput } from '@anime/repositories/anime-episodes'
import type { AnimeEpisodeDetail } from '@anime/types'
import type { AnimeEpisodePlaybackState } from '@anime/types/anime-episode.d-types'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { sourceRefresher } from '@streaming/services/source-refresh'
import { streamingService } from '@streaming/services/streaming'
import type { AnimeKnownOptions } from '@anime/utils/anime-known'
import { loadEpisodeDurations } from './durations'
import { loadEpisodesPage } from './episodes-page'
import { loadEpisodeDetail, loadEpisodeForPage } from './episode-detail'
import { loadEpisodePlaybackState } from './playback-poll'

/**
 * Coordinates repository access, mapping and caching for episode reads.
 *
 * @remarks
 * **Pipeline:** cache → repository (page + count in parallel) → mapper → cache.
 * Not-found outcomes are domain errors: never cached, never stale-served.
 *
 * @see {@link animeEpisodesCache}
 */
export const animeEpisodesService = {
  /**
   * Loads one page of an anime's episodes plus the total count.
   *
   * @param input - `{ malId, page, limit }`; `animeKnown` skips the existence
   * check on a cache miss for a caller that already resolved the anime
   * @returns `{ value: { list, total }, isStale }`
   *
   * @throws {AnimeNotFoundError} When the anime is missing or adult
   * @throws {InfraError} On database/cache failure with no stale copy
   *
   * @example
   * ```typescript
   * const { value } = await animeEpisodesService.getEpisodes({ malId: 1, page: 1, limit: 24 })
   * // value.list[0] → { id, number: 1, title: 'Asteroid Blues', duration, aired }
   * ```
   */
  async getEpisodes(
    input: EpisodesPageInput & AnimeKnownOptions
  ): Promise<StaleResult<AnimeEpisodesPage>> {
    return loadEpisodesPage(input)
  },

  /**
   * Loads one episode by number, with its synopsis and freshly minted playback.
   *
   * @remarks
   * Signed playback URLs are NEVER cached in Redis/Dragonfly: episode metadata
   * is resolved through {@link withStaleCache} with an empty playback shell,
   * and signed `playback` sources/subtitles are minted fresh per request via
   * {@link streamingService.getEpisodePlayback}.
   *
   * The provider service refreshes the episode's sources
   * ({@link sourceRefresher}). The refresh is awaited only when the episode
   * has no sources yet or `options.refresh` is set, and then for at most
   * {@link PRIMARY_SOURCE_WAIT_MS}: past it the response carries what exists
   * with `playbackPending: true`. With cached sources nothing is asked at all:
   * they live in the playback cache for a day, so a provider service that does
   * not answer never delays or breaks the response.
   *
   * @param malId - Parent anime MAL ID
   * @param number - Episode number
   * @returns `{ value: AnimeEpisodeDetail, isStale }`
   *
   * @throws {AnimeNotFoundError} When the anime is missing
   * @throws {EpisodeNotFoundError} When the anime exists but the episode does not
   * @throws {EpisodeNotAiredError} When the episode has not aired yet
   * @throws {InfraError} On database/cache failure with no stale copy
   */
  async getEpisode(
    malId: number,
    number: number,
    options?: { refresh?: boolean }
  ): Promise<StaleResult<AnimeEpisodeDetail>> {
    return loadEpisodeDetail(malId, number, options)
  },

  /**
   * Loads one episode's metadata for its watch page.
   *
   * @remarks
   * No signed playback is minted and nothing is waited for: the persistent
   * player resolves the episode's sources itself through the playback
   * endpoint when it activates, and polls while they hydrate. The page only
   * keeps that endpoint fed: when the episode has no sources a provider
   * refresh starts (not awaited), otherwise the usual cooldown-gated
   * background refresh runs. The page HTML is edge-cached, so this is only a
   * best-effort warm-up: the playback endpoint also starts a resolve for an
   * episode without sources. An unreleased episode returns its metadata and
   * starts nothing.
   *
   * @param malId - Parent anime MAL ID
   * @param number - Episode number
   * @returns Metadata with an empty playback shell, never signed URLs
   *
   * @throws {AnimeNotFoundError} When the anime is missing
   * @throws {EpisodeNotFoundError} When the anime exists but the episode does not
   * @throws {InfraError} On database/cache failure with no stale copy
   */
  async getEpisodeForPage(
    malId: number,
    number: number
  ): Promise<StaleResult<AnimeEpisodeDetail>> {
    return loadEpisodeForPage(malId, number)
  },

  /**
   * Loads only the playback of one episode, for the player's polling.
   *
   * @remarks
   * Cheap on purpose: no metadata cache. It follows a resolve that is still
   * running (`pending`), asking the scraper for its latest snapshot. When the
   * episode has no sources and nothing is pending it starts the resolve itself
   * (cooldown-gated, never awaited) and answers `pending: true` so the player
   * polls: the edge-cached watch page may never reach the app, so this
   * endpoint is the reliable trigger. Signed URLs are minted fresh: never cache.
   *
   * @param malId - Parent anime MAL ID
   * @param number - Episode number
   * @returns Fresh playback plus whether slower providers still hydrate
   *
   * @throws {AnimeNotFoundError} When the anime is missing
   * @throws {EpisodeNotFoundError} When the anime exists but the episode does not
   * @throws {EpisodeNotAiredError} When the episode has not aired yet
   * @throws {InfraError} On database failure
   */
  async getEpisodePlayback(
    malId: number,
    number: number
  ): Promise<AnimeEpisodePlaybackState> {
    return loadEpisodePlaybackState(malId, number)
  },

  /** Seconds each source lasts, by source id; same length, same cut. */
  getEpisodeDurations: loadEpisodeDurations,
}
