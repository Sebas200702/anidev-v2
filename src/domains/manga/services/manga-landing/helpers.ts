/**
 * Shapes of the manga landing payload.
 *
 * @module domains/manga/services/manga-landing/helpers
 */
import type { RankedRow } from '@manga/repositories/manga-landing'
import type { GroupRow } from '@manga/repositories/manga-landing'
import type { MangaGroup, RankedManga } from '@manga/types'
import { buildMediaUrl } from '@media/mappers/media-url'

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

/** Groups in the order their names are listed. */
export const toGroups = (
  rows: readonly GroupRow[],
  order: readonly string[]
): MangaGroup[] =>
  order.flatMap((name) =>
    rows
      .filter((row) => row.name === name)
      .map(({ count, coverIds }) => ({
        name,
        count,
        coverUrls: (coverIds ?? []).map((id) => coverUrl(id, 'small')),
      }))
  )
