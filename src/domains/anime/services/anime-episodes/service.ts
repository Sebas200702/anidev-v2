/**
 * Application service for the anime episode catalog.
 *
 * @module domains/anime/services/anime-episodes/service
 */
import { PRIMARY_SOURCE_WAIT_MS } from '@anime/constants'
import { episodeNotFound } from '@anime/errors'
import {
  type AnimeEpisodesPage,
  animeEpisodesCache,
} from '@anime/cache/anime-episodes'
import { mapAnimeEpisodeItems } from '@anime/mappers/anime-episode'
import {
  type EpisodesPageInput,
  animeEpisodesRepository,
} from '@anime/repositories/anime-episodes'
import type { AnimeEpisodeDetail } from '@anime/types'
import type { AnimeEpisodePlaybackState } from '@anime/types/anime-episode.d-types'
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { CacheTtl } from '@lib/cache/config'
import {
  isPlaybackPending,
  sourceRefresher,
} from '../../../streaming/services/source-refresh'
import { streamingService } from '../../../streaming/services/streaming'
import {
  assertAnimeExists,
  type AnimeKnownOptions,
  waitWithin,
} from './helpers'
import { loadEpisodeMeta } from './episode-meta'
import { buildPlaybackLanguages } from './playback-languages'
import { startResolveIfEmpty } from './playback-resolve'

const setStale = <T>(key: string, value: T) =>
  cacheSet(key, value, { ttlSeconds: CacheTtl.Stale })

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
    const { malId, page, limit, animeKnown } = input
    const key = animeEpisodesCache.pageKey(malId, page, limit)
    return withStaleCache({
      key,
      staleKey: `${key}:stale`,
      getCache: () => animeEpisodesCache.getPage(malId, page, limit),
      getStaleCache: (staleKey) => cacheGet<AnimeEpisodesPage>(staleKey),
      setCache: (_, value) =>
        animeEpisodesCache.setPage(malId, page, limit, value),
      setStaleCache: setStale,
      compute: async () => {
        if (!animeKnown) await assertAnimeExists(malId)
        const [rows, total] = await Promise.all([
          animeEpisodesRepository.getEpisodesPage({ malId, page, limit }),
          animeEpisodesRepository.countEpisodes(malId),
        ])
        return { list: mapAnimeEpisodeItems(rows), total }
      },
    })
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
   * @throws {InfraError} On database/cache failure with no stale copy
   */
  async getEpisode(
    malId: number,
    number: number,
    options?: { refresh?: boolean }
  ): Promise<StaleResult<AnimeEpisodeDetail>> {
    const { value: episode, isStale } = await loadEpisodeMeta(malId, number)

    let playback = await streamingService.getEpisodePlayback(episode.id)
    const hasSources = playback.sub.length > 0 || playback.dub.length > 0
    const target = { malId, episodeNumber: number, episodeId: episode.id }
    let hasTimedOut = false

    // Sources are cached for a day. Cached sources are served as they are and
    // an aging entry is renewed silently behind the response (never awaited,
    // never surfaced); a link that dies anyway is re-resolved by the stream
    // proxy before it answers. Only a forced refresh or an empty cache waits.
    if (hasSources && !options?.refresh) {
      sourceRefresher.refreshIfStale(target).catch(() => undefined)
    }
    if (options?.refresh || !hasSources) {
      // Refs survive the refresh: URLs signed now serve the fresh link, and
      // the stream proxy waits for this refresh before reading the source. The
      // wait is bounded; the refresh itself keeps running past it.
      const outcome = await waitWithin(
        sourceRefresher.refresh(target),
        PRIMARY_SOURCE_WAIT_MS
      )
      if (outcome.timedOut) hasTimedOut = true
      else if (outcome.value) {
        playback = await streamingService.getEpisodePlayback(episode.id)
      }
    }

    const playbackPending = hasTimedOut || (await isPlaybackPending(episode.id))

    return {
      value: {
        ...episode,
        playback: { ...playback, languages: buildPlaybackLanguages(playback) },
        playbackPending,
      },
      isStale,
    }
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
   * episode without sources.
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
    const result = await loadEpisodeMeta(malId, number)
    const target = { malId, episodeNumber: number, episodeId: result.value.id }
    const hasSources = await streamingService.hasEpisodeSources(result.value.id)
    void (hasSources
      ? sourceRefresher.refreshInBackground(target)
      : sourceRefresher.refresh(target))
    return result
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
   * endpoint is the reliable trigger. Signed URLs are minted fresh, so callers must not cache
   * it.
   *
   * @param malId - Parent anime MAL ID
   * @param number - Episode number
   * @returns Fresh playback plus whether slower providers still hydrate
   *
   * @throws {AnimeNotFoundError} When the anime is missing
   * @throws {EpisodeNotFoundError} When the anime exists but the episode does not
   * @throws {InfraError} On database failure
   */
  async getEpisodePlayback(
    malId: number,
    number: number
  ): Promise<AnimeEpisodePlaybackState> {
    const row = await animeEpisodesRepository.getEpisodeByNumber(malId, number)
    if (!row) {
      await assertAnimeExists(malId)
      throw episodeNotFound(malId, number)
    }
    // The anime floor (adult = missing) still applies to existing rows.
    const [, wasPending] = await Promise.all([
      assertAnimeExists(malId),
      isPlaybackPending(row.id),
    ])
    // The scraper keeps late providers in memory and no longer stores them, so
    // while some are pending the poll asks it again; the answer lands in the
    // playback cache read just below. Bounded: past it, answer with what exists.
    if (wasPending) {
      await waitWithin(
        sourceRefresher.poll({
          malId,
          episodeNumber: number,
          episodeId: row.id,
        }),
        PRIMARY_SOURCE_WAIT_MS
      )
    }
    const started =
      !wasPending &&
      (await startResolveIfEmpty({
        malId,
        episodeNumber: number,
        episodeId: row.id,
      }))
    const [playback, pending] = await Promise.all([
      streamingService.getEpisodePlayback(row.id),
      wasPending ? isPlaybackPending(row.id) : false,
    ])
    return {
      playback: { ...playback, languages: buildPlaybackLanguages(playback) },
      pending: pending || started,
    }
  },
}
