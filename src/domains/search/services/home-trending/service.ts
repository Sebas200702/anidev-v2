/**
 * The home trending dossier: the #1 record of every catalog.
 *
 * @module domains/search/services/home-trending/service
 */
import { cacheGet, cacheSet, withCache } from '@lib/cache'
import { getAnimeMediaByIds } from '@media/services/get-anime-media'
import type { MediaAsset } from '@media/types'
import { homeTrendingRepository as repo } from '@search/repositories/home-trending'
import { logger } from '@utils/logger-util'
import {
  HOME_TRENDING_CACHE_KEY,
  HOME_TRENDING_CACHE_TTL,
  HOME_TRENDING_KINDS,
} from './constants'
import { mapMagazineEntry, mapStudioEntry } from './mapper-companies'
import { mapAnimeEntry, mapMangaEntry, mapMusicEntry } from './mapper-media'
import {
  mapArtistEntry,
  mapCharacterEntry,
  mapStaffEntry,
} from './mapper-people'
import type { TrendingEntry, TrendingKind } from './types'

type Loader = () => Promise<TrendingEntry | undefined>

/**
 * Loaders of every pick. The music pick is the anime pick's first opening,
 * so both share one anime query.
 */
const buildLoaders = (): Record<TrendingKind, Loader> => {
  const anime = repo.getAnime()
  return {
    anime: async () => {
      const row = await anime
      if (!row) return undefined
      // Artwork is optional: a media failure keeps the entry, without it.
      const media = await getAnimeMediaByIds([row.malId]).catch(
        (): Record<number, MediaAsset[]> => ({})
      )
      return mapAnimeEntry(row, media[row.malId] ?? [])
    },
    manga: async () => mapOptional(await repo.getManga(), mapMangaEntry),
    character: async () =>
      mapOptional(await repo.getCharacter(), mapCharacterEntry),
    music: async () => {
      const row = await anime
      return row && mapOptional(await repo.getMusic(row.malId), mapMusicEntry)
    },
    artist: async () => mapOptional(await repo.getArtist(), mapArtistEntry),
    studio: async () => mapOptional(await repo.getStudio(), mapStudioEntry),
    magazine: async () =>
      mapOptional(await repo.getMagazine(), mapMagazineEntry),
    staff: async () => mapOptional(await repo.getStaff(), mapStaffEntry),
  }
}

const mapOptional = <Row>(
  row: Row | undefined,
  map: (row: Row) => TrendingEntry
) => (row ? map(row) : undefined)

/**
 * Service of the home trending dossier.
 *
 * @remarks
 * Ranked by catalog statistics, not search logs (too sparse), so it is the
 * same for every visitor and cached for {@link HOME_TRENDING_CACHE_TTL}
 * under {@link HOME_TRENDING_CACHE_KEY}. Picks load in parallel; one that
 * fails or finds nothing is left out instead of failing the home, and a
 * dossier missing a failed pick is not cached.
 */
export const homeTrendingService = {
  /** @returns One entry per catalog, in {@link HOME_TRENDING_KINDS} order */
  async getDossier(): Promise<TrendingEntry[]> {
    let hasFailed = false
    return withCache<TrendingEntry[]>({
      key: HOME_TRENDING_CACHE_KEY,
      getCache: (key) => cacheGet<TrendingEntry[]>(key),
      setCache: (key, value) =>
        cacheSet(key, value, { ttlSeconds: HOME_TRENDING_CACHE_TTL }),
      shouldCache: () => !hasFailed,
      compute: async () => {
        const loaders = buildLoaders()
        const results = await Promise.allSettled(
          HOME_TRENDING_KINDS.map((kind) => loaders[kind]())
        )
        return results.flatMap((result, index) => {
          if (result.status === 'fulfilled') return result.value ?? []
          hasFailed = true
          logger.warn(
            { err: result.reason, kind: HOME_TRENDING_KINDS[index] },
            'trending pick unavailable'
          )
          return []
        })
      },
    })
  },
}
