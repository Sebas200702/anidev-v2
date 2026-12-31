/**
 * View model of the results toolbar: range shown and sort links.
 *
 * @module domains/search/components/search-toolbar/view
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { SEARCH_SORTS_BY_TYPE } from '@search/constants'
import { buildSearchPath, type SearchUrlState } from '@search/utils/search-url'
import { humanize, SORT_LABELS } from '@search/utils/search-labels'
import type { ToolbarSort, ToolbarView } from './types'

/**
 * The page's default order comes first: `Best match` with a query (the
 * relevance sort, implicit in the URL), `Default` without one.
 */
export const buildToolbarView = (
  state: SearchUrlState,
  total: number,
  pageSize: number,
  locale?: Locale
): ToolbarView => {
  const t = translator(locale)
  const first = (state.page - 1) * pageSize + 1
  const last = Math.min(state.page * pageSize, total)
  const buildSortHref = (sort: string | undefined) =>
    buildSearchPath({ ...state, sort, page: 1 })
  const fields = SEARCH_SORTS_BY_TYPE[state.type].filter(
    (sort) => sort !== 'relevance'
  )
  const sorts: ToolbarSort[] = [
    {
      key: 'default',
      label: t(state.q ? SORT_LABELS.relevance : 'Default'),
      href: buildSortHref(undefined),
      isCurrent: !state.sort || state.sort === 'relevance',
    },
    ...fields.map((sort) => ({
      key: sort,
      label: t(SORT_LABELS[sort] ?? humanize(sort)),
      href: buildSortHref(sort),
      isCurrent: state.sort === sort,
    })),
  ]
  return {
    range: total > 0 && first <= last ? `${first}–${last}` : '0',
    current: sorts.find(({ isCurrent }) => isCurrent)?.label ?? sorts[0].label,
    sorts,
  }
}
