/**
 * Pure mapping from `GET /api/search` payloads to quick-search rows.
 *
 * @module shared/components/quick-search/rows
 * @remarks
 * One mapper per catalog ({@link module:shared/components/quick-search/rows-media},
 * {@link module:shared/components/quick-search/rows-people}). Malformed
 * entries are skipped: the modal must never break on one odd hit.
 */
import { isRaw } from './row-guards'
import type { Raw } from './row-guards'
import { toMusicRow, toTitleRow } from './rows-media'
import { toArtistRow, toCharacterRow, toStaffRow } from './rows-people'
import { toMagazineRow, toStudioRow } from './rows-companies'
import type { QuickSearchRow, QuickSearchType } from './types'

export { buildFullSearchHref } from './row-guards'

/** Every catalog needs 3+ characters before a search fires. */
export const getMinQueryLength = (_type: QuickSearchType): number => 3

const MAPPERS: Record<QuickSearchType, (raw: Raw) => QuickSearchRow | null> = {
  anime: (raw) => toTitleRow('anime', raw),
  manga: (raw) => toTitleRow('manga', raw),
  music: toMusicRow,
  characters: toCharacterRow,
  artists: toArtistRow,
  staff: toStaffRow,
  studios: toStudioRow,
  magazines: toMagazineRow,
}

/** Rows for one `GET /api/search` page of `type`. */
export const toQuickRows = (
  type: QuickSearchType,
  list: readonly unknown[]
): QuickSearchRow[] =>
  list
    .filter(isRaw)
    .map(MAPPERS[type])
    .filter((row): row is QuickSearchRow => row !== null)
