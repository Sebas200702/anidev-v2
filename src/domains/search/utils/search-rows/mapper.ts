/**
 * Pure mapping from `GET /api/search` payloads to quick-search rows.
 *
 * @module domains/search/utils/search-rows/mapper
 * @remarks
 * One mapper per catalog ({@link module:domains/search/utils/search-rows/media},
 * {@link module:domains/search/utils/search-rows/people}). Malformed
 * entries are skipped: the modal must never break on one odd hit.
 */
import { SEARCH_QUERY_MIN_LENGTH } from '@search/constants'
import { isRaw, type Raw } from './guards'
import { toMusicRow, toTitleRow } from './media'
import { toArtistRow, toCharacterRow, toStaffRow } from './people'
import { toMagazineRow, toStudioRow } from './companies'
import type { QuickSearchRow, QuickSearchType } from './types'

/** Every catalog needs 3+ characters before a search fires. */
export const getMinQueryLength = (_type: QuickSearchType): number =>
  SEARCH_QUERY_MIN_LENGTH

const rowMappers: Record<QuickSearchType, (raw: Raw) => QuickSearchRow | null> =
  {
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
    .map(rowMappers[type])
    .filter((row): row is QuickSearchRow => row !== null)
