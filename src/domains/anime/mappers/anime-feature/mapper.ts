/**
 * Maps an anime row plus its artwork into a home feature.
 *
 * @module domains/anime/mappers/anime-feature/mapper
 */
import { ARTWORK_MIN_SIZE } from '@anime/constants'
import {
  buildAnimeAssetUrl,
  buildArtworkPool,
  mapCarouselItem,
  type MapCarouselItemInput,
  pickBestAsset,
} from '@anime/mappers/anime-carousel'
import type { AnimeFeature } from '@anime/types'
import { buildCatalogHref } from '@utils/entity-route'

/**
 * Builds an {@link AnimeFeature}: the carousel slide fields (banner, logo,
 * synopsis, genres, score, year, season) plus clear art and facts.
 *
 * @param input - Anime row, its media assets and genres
 *
 * @example
 * ```typescript
 * mapAnimeFeature({ anime, media, genres }).clearArt
 * // '/media/anime/16498/clearart/default/1?source=fanart'
 * ```
 */
export const mapAnimeFeature = (input: MapCarouselItemInput): AnimeFeature => {
  const { anime, media } = input
  const english = anime.titleEnglish?.trim()

  return {
    ...mapCarouselItem(input),
    altTitle: english && english !== anime.title ? english : undefined,
    clearArt: buildAnimeAssetUrl(
      anime.malId,
      'clearart',
      pickBestAsset(media, 'clearart')
    ),
    clearArtPool: buildArtworkPool(
      anime.malId,
      media,
      ['clearart'],
      ARTWORK_MIN_SIZE.clearart
    ),
    type: anime.type ?? null,
    episodes: anime.episodes ?? null,
    members: anime.members ?? null,
    href: buildCatalogHref('anime', anime.malId, anime.title),
  }
}
