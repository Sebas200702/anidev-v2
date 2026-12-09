/**
 * @module domains/music/services/anime-music/service
 * @remarks Public read exposing an anime's linked music so other domains consume the music
 * domain through its service surface instead of importing {@link animeMusicRepository} directly.
 * Returns the theme rows with their MAL metadata (`sequence`, `episodes`).
 * Cache-first via {@link withStaleCache}: on infra failure serves the last-known-good snapshot
 * tagged stale instead of throwing.
 */
import { animeMusicRepository } from '@music/repositories/anime-music'
import { musicRelationRepository } from '@music/repositories/music-relation'
import { musicStreamRepository } from '@music/repositories/music-stream'
import type { AnimeThemeWithCredits } from '@music/types/music-db-types'
import { animeMusicCache } from '@music/cache/anime-music-cache'
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import { CacheTtl } from '@lib/cache/config'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { attachArtists, attachStreams } from './helpers'

const findThemesWithArtists = async (
  animeId: number
): Promise<AnimeThemeWithCredits[]> => {
  const themes = await animeMusicRepository.findMusicByAnimeId(animeId)
  const ids = themes.map(({ id }) => id)
  const [artists, streams] = await Promise.all([
    musicRelationRepository.findArtistsByMusicIds(ids),
    musicStreamRepository.findStreamsByMusicIds(ids),
  ])
  return attachStreams(attachArtists(themes, artists), streams)
}

/**
 * Loads the music entries linked to an anime.
 *
 * @param animeId - Internal anime identifier (MAL ID in this schema)
 * @returns `{ value, isStale }` — Partial {@link MusicDB} rows linked to the
 * anime plus a stale flag when served from last-known-good data
 * @throws {InfraError} When the repository fails and no stale value exists
 * @see {@link animeMusicRepository.findMusicByAnimeId}
 * @example
 * ```typescript
 * const { value: tracks, isStale } = await getMusicByAnimeId(5114)
 * ```
 */
export const getMusicByAnimeId = async (
  animeId: number
): Promise<StaleResult<AnimeThemeWithCredits[]>> =>
  withStaleCache({
    key: animeMusicCache.key(animeId),
    staleKey: `${animeMusicCache.key(animeId)}:stale`,
    getCache: () => animeMusicCache.get(animeId),
    getStaleCache: (key) => cacheGet<AnimeThemeWithCredits[]>(key),
    setCache: (_, value) => animeMusicCache.set(animeId, value),
    setStaleCache: (key, value) =>
      cacheSet(key, value, { ttlSeconds: CacheTtl.Stale }),
    compute: () => findThemesWithArtists(animeId),
  })
