/**
 * Maps a sequel/prequel chain into watch-order entries.
 *
 * @module domains/anime/mappers/anime-watch-order/mapper
 */
import type { WatchOrderRow } from '@anime/repositories/anime-watch-order'
import type { AnimeWatchOrderEntry } from '@anime/types'
import { buildMediaUrl } from '@media/mappers/media-url'
import { buildCatalogHref } from '@utils/entity-route'

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).toLowerCase()

const yearOf = (date: Date | string | null): number | null => {
  if (!date) return null
  const parsed = date instanceof Date ? date : new Date(date)
  const year = parsed.getUTCFullYear()
  return Number.isNaN(year) ? null : year
}

/**
 * Premiere label of a chain entry: `Spring 2014`, `2014` or `null`.
 *
 * @remarks
 * The date is what tells apart two entries whose names barely differ (a
 * "Part 3" from 2014 and its continuation from 2015).
 *
 * @example
 * ```ts
 * getPremieredLabel({ season: 'spring', year: 2014, airedFrom: null })
 * // 'Spring 2014'
 * ```
 */
export const getPremieredLabel = ({
  season,
  year,
  airedFrom,
}: Pick<WatchOrderRow, 'season' | 'year' | 'airedFrom'>): string | null => {
  const when = year || yearOf(airedFrom)
  if (!when) return null
  return season && year ? `${capitalize(season)} ${when}` : String(when)
}

/**
 * Maps chain rows, already in watch order, into numbered entries.
 *
 * @param rows - Chain from {@link animeWatchOrderRepository.getSequelChain}
 * @param currentMalId - Title the viewer is on (marked `isCurrent`)
 * @returns One entry per row, positions starting at 1
 */
export const mapWatchOrderEntries = (
  rows: readonly WatchOrderRow[],
  currentMalId: number
): AnimeWatchOrderEntry[] =>
  rows.map((row, index) => ({
    position: index + 1,
    malId: row.malId,
    title: row.title,
    titleEnglish:
      row.titleEnglish && row.titleEnglish !== row.title
        ? row.titleEnglish
        : null,
    titleJapanese:
      row.titleJapanese && row.titleJapanese !== row.title
        ? row.titleJapanese
        : null,
    type: row.type && row.type !== 'Unknown' ? row.type : null,
    episodes: row.episodes ?? null,
    status: row.status ?? null,
    premiered: getPremieredLabel(row),
    smallImageUrl: buildMediaUrl({
      entity: 'anime',
      entity_id: row.malId,
      type: 'poster',
      size: 'small',
      source: 'myanimelist',
    }),
    href: buildCatalogHref('anime', row.malId, row.title),
    isCurrent: row.malId === currentMalId,
  }))
