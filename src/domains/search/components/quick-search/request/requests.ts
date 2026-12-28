/**
 * `GET /api/search` and `GET /api/search/all` calls of the quick-search modal.
 *
 * @module domains/search/components/quick-search/request/requests
 * @remarks
 * A catalog tab makes one `GET /api/search` request; the All tab makes one
 * `GET /api/search/all` request, which searches every catalog server-side and
 * flags a failed one instead of failing — one catalog being down never
 * empties the tab.
 */
import { qsText } from '@search/components/quick-search/text'
import { labelOf } from '@shared/i18n/messages'
import {
  QUICK_SEARCH_ALL_TYPES,
  QUICK_SEARCH_LABELS,
} from '@search/components/quick-search/constants'
import {
  rankGroups,
  toQuickRows,
  type QuickSearchGroup,
  type QuickSearchRow,
  type QuickSearchType,
} from '@search/utils/search-rows'
import { QuickSearchRequestError } from './errors'

/** One catalog page: mapped rows plus the catalog-wide total. */
export interface CatalogPage {
  rows: QuickSearchRow[]
  total: number
}

/** Fetches and maps one catalog page. */
export const fetchCatalog = async (
  type: QuickSearchType,
  q: string,
  limit: number,
  signal?: AbortSignal
): Promise<CatalogPage> => {
  const params = new URLSearchParams({ q, type, limit: String(limit) })
  const response = await fetch(`/api/search?${params}`, { signal })
  if (!response.ok)
    throw new QuickSearchRequestError(String(response.status), response.status)
  const body = (await response.json()) as {
    data?: unknown[]
    meta?: { total?: number }
  }
  const rows = toQuickRows(type, body.data ?? [])
  return { rows, total: body.meta?.total ?? rows.length }
}

/** One catalog group as `GET /api/search/all` returns it. */
interface AllGroup {
  type?: string
  list?: unknown[]
  total?: number
  error?: boolean
}

const isKnownType = (type: unknown): type is QuickSearchType =>
  (QUICK_SEARCH_ALL_TYPES as readonly unknown[]).includes(type)

/**
 * Searches every catalog at once for the All tab, in one
 * `GET /api/search/all` request.
 *
 * @returns Non-empty groups in section order and a total per catalog
 * (plus `all`); a catalog the server flags `error` is skipped, and the
 * call rejects only on a non-OK answer or when every catalog failed
 */
export const fetchAllGroups = async (
  q: string,
  limit: number,
  signal?: AbortSignal
): Promise<{ groups: QuickSearchGroup[]; totals: Record<string, number> }> => {
  const params = new URLSearchParams({ q, limit: String(limit) })
  const response = await fetch(`/api/search/all?${params}`, { signal })
  if (!response.ok)
    throw new QuickSearchRequestError(String(response.status), response.status)
  const { data = [] } = (await response.json()) as { data?: AllGroup[] }
  if (data.length && data.every((group) => group.error)) {
    throw new QuickSearchRequestError('Every catalog failed')
  }
  const totals: Record<string, number> = { all: 0 }
  const groups: QuickSearchGroup[] = []
  for (const { type, list = [], total, error } of data) {
    if (error || !isKnownType(type)) continue
    const rows = toQuickRows(type, list)
    totals[type] = total ?? rows.length
    totals.all += totals[type]
    if (rows.length)
      groups.push({
        type,
        label: labelOf(qsText(), QUICK_SEARCH_LABELS[type]),
        rows,
        total: totals[type],
      })
  }
  return { groups: rankGroups(q, groups), totals }
}
