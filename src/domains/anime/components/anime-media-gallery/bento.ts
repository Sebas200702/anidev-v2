/**
 * Pure layout helpers for the bento media gallery.
 *
 * @module domains/anime/components/anime-media-gallery/bento
 * @remarks
 * Shapes follow each image's real aspect so crops stay small: the featured
 * item (first trailer, else first banner) is a wide hero (4×2 from md),
 * posters (2:3) are tall, backgrounds, banners and videos (16:9 or wider) are
 * wide. The rest is ordered in bands that pack the grid without holes, which
 * also keeps twin posters apart.
 */
import type { AnimeMediaItem } from '@anime/types'
import { isVideoMedia } from './helpers'
import { GRID_COLUMNS } from './constants'
import { countGridHoles } from './packing'
import type { BentoTile, TileShape } from './types'

const kindOf = ({ mediaType }: AnimeMediaItem): string =>
  mediaType.toLowerCase()

const WIDE_KINDS = new Set(['background', 'banner'])

/**
 * Shape of a non-featured tile.
 *
 * @param item - Media item
 *
 * @example
 * ```typescript
 * getTileShape(poster) // 'tall'
 * ```
 */
export const getTileShape = (item: AnimeMediaItem): TileShape => {
  if (isVideoMedia(item)) return 'wide'
  const kind = kindOf(item)
  if (kind === 'poster') return 'tall'
  return WIDE_KINDS.has(kind) ? 'wide' : 'base'
}

const findFeatured = (items: AnimeMediaItem[]): AnimeMediaItem | undefined =>
  items.find(isVideoMedia) ?? items.find((item) => kindOf(item) === 'banner')

const isEven = (count: number) => count % 2 === 0

/**
 * Orders tiles in `tall, wide, tall, wide` bands — the only mix that packs a
 * 4-column (and the 2-column mobile) grid without holes: two posters flank
 * two stacked wide tiles. A lone leftover poster becomes a 2×2 block beside
 * two stacked wide tiles; other leftover wide tiles pair up per row, leftover
 * posters close the grid, base tiles go last.
 */
const orderInBands = (tiles: BentoTile[]): BentoTile[] => {
  const tall = tiles.filter(({ shape }) => shape === 'tall')
  const wide = tiles.filter(({ shape }) => shape === 'wide')
  const base = tiles.filter(({ shape }) => shape === 'base')
  const bands = Math.min(
    Math.floor(tall.length / 2),
    Math.floor(wide.length / 2)
  )
  const banded = Array.from({ length: bands * 2 }, (_, index) => [
    tall[index],
    wide[index],
  ]).flat()
  const restWide = wide.slice(bands * 2)
  const restTall = tall.slice(bands * 2)
  // A lone poster cannot pair: as a 2×2 block beside two stacked wide tiles
  // it still closes a band.
  const lone =
    !isEven(restTall.length) && restWide.length >= 2
      ? [{ ...restTall[0], shape: 'block' as const }, ...restWide.splice(0, 2)]
      : []
  return [
    ...banded,
    ...lone,
    ...restWide,
    ...(lone.length > 0 ? restTall.slice(1) : restTall),
    ...base,
  ]
}

const hasNoHoles = (tiles: BentoTile[]) =>
  GRID_COLUMNS.every(
    (columns) =>
      countGridHoles(
        tiles.map(({ shape }) => shape),
        columns
      ) === 0
  )

/** Longest prefix of at most `limit` tiles that leaves no grid holes. */
const trimToWholeRows = (tiles: BentoTile[], limit: number): BentoTile[] => {
  for (let count = Math.min(limit, tiles.length); count > 0; count -= 1) {
    const prefix = tiles.slice(0, count)
    if (hasNoHoles(prefix)) return prefix
  }
  return tiles.slice(0, limit)
}

/**
 * Orders the gallery for the bento grid and assigns every tile a shape.
 *
 * @param items - Media items in source order
 * @param limit - Keep at most `limit` tiles, trimmed so the summary grid has
 * no holes at 2 or 4 columns (ignored when ≤ 0)
 * @returns The featured hero first, then {@link orderInBands} order; tiles
 * are never shrunk to squares
 */
export const buildBentoTiles = (
  items: AnimeMediaItem[],
  limit?: number
): BentoTile[] => {
  const featured = findFeatured(items)
  const rest = orderInBands(
    items
      .filter((item) => item !== featured)
      .map((item): BentoTile => ({ item, shape: getTileShape(item) }))
  )
  const tiles: BentoTile[] = featured
    ? [{ item: featured, shape: 'featured' }, ...rest]
    : rest
  return limit && limit > 0 ? trimToWholeRows(tiles, limit) : tiles
}

/**
 * File name the image viewer offers when downloading a gallery image.
 *
 * @param item - Media item
 * @param title - Anime title
 * @returns `<title-slug>-<kind>-<id>`, e.g. `cowboy-bebop-poster-42`
 */
export const getDownloadName = (
  item: AnimeMediaItem,
  title: string
): string => {
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'anime'
  return `${slug}-${kindOf(item)}-${item.id}`
}
