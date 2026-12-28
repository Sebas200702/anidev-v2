/**
 * Shapes of the manga landing payload.
 *
 * @module domains/manga/services/manga-landing/helpers
 */
import type {
  GroupRow,
  MagazineRow,
  RankedRow,
  ShelfRow,
} from '@manga/repositories/manga-landing'
import type { MangaGroup, RankedManga, ShelfManga } from '@manga/types'
import { buildMediaUrl } from '@media/mappers/media-url'
import { getMagazineLogo } from '@producer/utils/magazine-logo'

/** Magazines read from the database, the pool the pick is made from. */
export const MAGAZINE_CANDIDATES = 30
/** Magazines the landing shows. */
export const MAGAZINES_SHOWN = 10

export const coverUrl = (malId: number, size: 'small' | 'large'): string =>
  buildMediaUrl({ entity: 'manga', type: 'cover', size, entity_id: malId })

export const posterUrl = (malId: number): string =>
  buildMediaUrl({
    entity: 'anime',
    type: 'poster',
    size: 'large',
    entity_id: malId,
    source: 'myanimelist',
  })

export const toRanked = (rows: readonly RankedRow[]): RankedManga[] =>
  rows.map((row) => ({
    ...row,
    status: row.status ?? '',
    imageUrl: coverUrl(row.malId, 'large'),
  }))

export const toShelf = (rows: readonly ShelfRow[]): ShelfManga[] =>
  rows.map((row) => ({
    ...row,
    chapterNumber: Number(row.chapterNumber),
    imageUrl: coverUrl(row.malId, 'large'),
  }))

/** Groups in the order their names are listed. */
export const toGroups = (
  rows: readonly GroupRow[],
  order: readonly string[],
  size: 'small' | 'large' = 'small'
): MangaGroup[] =>
  order.flatMap((name) =>
    rows
      .filter((row) => row.name === name)
      .map(({ count, coverIds }) => ({
        name,
        count,
        coverUrls: (coverIds ?? []).map((id) => coverUrl(id, size)),
      }))
  )

/** Magazines with a logo in reader order, then the most read without one. */
export const pickMagazines = (rows: readonly MagazineRow[]): MagazineRow[] =>
  [
    ...rows.filter((row) => getMagazineLogo(row.name)),
    ...rows.filter((row) => !getMagazineLogo(row.name)),
  ].slice(0, MAGAZINES_SHOWN)
