/**
 * Maps the non-anime catalog cards to result rows.
 *
 * @module domains/search/mappers/search-result-row/mapper
 * @remarks
 * Reuses the quick-search row mappers, so the page and the modal show the
 * same facts. Their fallback links search the item's name in its own
 * catalog — useful from the modal, a loop on the results page — so those
 * are dropped; magazines link to the manga they serialize instead.
 */
import type { AnimeCard } from '@anime/types'
import type { MangaCard } from '@manga/types'
import type { CatalogSearchResult } from '@search/services/catalog-search'
import { toQuickRows } from '@utils/search-rows'
import type { QuickSearchRow } from '@utils/search-rows'
import type { SearchResultRow } from './types'

const getResultHref = (row: QuickSearchRow): string | undefined => {
  if (row.type === 'magazines') {
    return `/search/manga/magazine-${row.id.slice('magazines-'.length)}`
  }
  const url = new URL(row.href, 'https://local')
  const isSelfSearch =
    url.pathname === '/search' && url.searchParams.get('type') === row.type
  return isSelfSearch ? undefined : row.href
}

const toResultRows = (rows: QuickSearchRow[]): SearchResultRow[] =>
  rows.map((row) => ({
    ...row,
    key: row.id,
    href: getResultHref(row),
    isRound: row.thumb === 'round',
  }))

/**
 * Rows for a catalog result; anime returns `[]` because it renders as
 * `AnimeCard`s.
 */
export const mapSearchResultRows = (
  result: CatalogSearchResult
): SearchResultRow[] => {
  if (result.type === 'anime') return []
  return toResultRows(toQuickRows(result.type, result.list))
}

/** Manga list cards as book rows (home shelves); facts the list lacks are omitted. */
export const mapMangaListRows = (
  manga: readonly MangaCard[]
): SearchResultRow[] => toResultRows(toQuickRows('manga', manga))

/** Anime cards as rows, for the list view of the anime grid. */
export const mapAnimeListRows = (
  anime: readonly AnimeCard[]
): SearchResultRow[] =>
  toQuickRows('anime', anime).map((row) => ({
    ...row,
    key: row.id,
    isRound: false,
  }))
