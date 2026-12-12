/**
 * Maps anime rows, media assets and taxonomy into carousel slides.
 *
 * @module domains/anime/mappers/anime-carousel/mapper
 */
import {
  CAROUSEL_BACKDROP_TYPES,
  CAROUSEL_MEDIA_SIZES,
  CAROUSEL_SOURCE_PRIORITY,
} from '@anime/constants'
import type { CarouselItem } from '@anime/types'
import { detectMediaSource } from '@media/mappers/media-assets'
import { buildMediaUrl } from '@media/mappers/media-url'
import type { MediaAsset } from '@media/types'
import { slugify } from '@utils/string'
import type { MapCarouselItemInput } from './types'

type MediaSize = (typeof CAROUSEL_MEDIA_SIZES)[number]

const resolveSize = (size: string | null): MediaSize =>
  CAROUSEL_MEDIA_SIZES.find((candidate) => candidate === size) ?? 'default'

/**
 * Picks the best asset of a type, preferring richer upstream sources.
 *
 * @param assets - Every asset attached to the anime
 * @param mediaType - Asset category (`banner`, `clearlogo`)
 * @returns The preferred asset, or `undefined` when the type is absent
 *
 * @see {@link CAROUSEL_SOURCE_PRIORITY}
 */
export const pickBestAsset = (
  assets: MediaAsset[],
  mediaType: string
): MediaAsset | undefined => {
  const matches = assets.filter((asset) => asset.mediaType === mediaType)
  if (matches.length === 0) return undefined

  for (const source of CAROUSEL_SOURCE_PRIORITY) {
    const found = matches.find(
      (asset) => detectMediaSource(asset.src) === source
    )
    if (found) return found
  }

  return matches[0]
}

/**
 * Proxied `/media` URL of an anime artwork asset, or `''` without one.
 *
 * @param malId - Anime id
 * @param type - Media type (`banner`, `clearlogo`, `clearart`)
 * @param asset - Asset chosen by {@link pickBestAsset}
 */
export const buildAnimeAssetUrl = (
  malId: number,
  type: string,
  asset: MediaAsset | undefined
): string =>
  asset
    ? buildMediaUrl({
        entity: 'anime',
        entity_id: malId,
        type,
        size: resolveSize(asset.size),
        index: 1,
        source: detectMediaSource(asset.src),
      })
    : ''

/** URL of the best slide backdrop ({@link CAROUSEL_BACKDROP_TYPES}). */
const buildBackdropUrl = (malId: number, media: MediaAsset[]): string => {
  for (const type of CAROUSEL_BACKDROP_TYPES) {
    const asset = pickBestAsset(media, type)
    if (asset) return buildAnimeAssetUrl(malId, type, asset)
  }
  return ''
}

/**
 * Builds one carousel slide.
 *
 * @param input - Anime row plus its media assets and genres
 * @returns A {@link CarouselItem} with proxied media URLs
 *
 * @remarks
 * Missing artwork yields an empty string rather than a broken URL, and null
 * numerics fall back to `0` so the slide always validates.
 *
 * @example
 * ```typescript
 * const slide = mapCarouselItem({ anime, media, genres })
 * ```
 */
export const mapCarouselItem = ({
  anime,
  media,
  genres,
}: MapCarouselItemInput): CarouselItem => ({
  malId: anime.malId,
  title: anime.title,
  clearLogo: buildAnimeAssetUrl(
    anime.malId,
    'clearlogo',
    pickBestAsset(media, 'clearlogo')
  ),
  bannerImage: buildBackdropUrl(anime.malId, media),
  description: anime.synopsis ?? '',
  genres: genres.map((genre) => ({
    malId: genre.malId,
    name: genre.name,
    url: `/search/anime/genre-${encodeURIComponent(slugify(genre.name))}`,
  })),
  score: anime.score ?? 0,
  year: anime.year ?? 0,
  season: anime.season ?? 'Unknown',
})
