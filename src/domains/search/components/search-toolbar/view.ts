/**
 * View model of the results toolbar: range shown and sort links.
 *
 * @module domains/search/components/search-toolbar/view
 */
import { SEARCH_SORTS_BY_TYPE } from '@search/constants'
import { buildSearchPath, type SearchUrlState } from '@search/utils/search-url'
import { humanize, SORT_LABELS } from '@search/components/search-filters/labels'

/** One entry of the sort menu. */
export interface ToolbarSort {
  label: string
  href: string
  isCurrent: boolean
}

export interface ToolbarView {
  /** `25–48`, or `0` without results. */
  range: string
  /** Label of the order in use. */
  current: string
  sorts: ToolbarSort[]
}

/**
 * The page's default order comes first: `Best match` with a query (the
 * relevance sort, implicit in the URL), `Default` without one.
 */
export const buildToolbarView = (
  state: SearchUrlState,
  total: number,
  pageSize: number
): ToolbarView => {
  const first = (state.page - 1) * pageSize + 1
  const last = Math.min(state.page * pageSize, total)
  const hrefFor = (sort: string | undefined) =>
    buildSearchPath({ ...state, sort, page: 1 })
  const fields = SEARCH_SORTS_BY_TYPE[state.type].filter(
    (sort) => sort !== 'relevance'
  )
  const sorts: ToolbarSort[] = [
    {
      label: state.q ? SORT_LABELS.relevance : 'Default',
      href: hrefFor(undefined),
      isCurrent: !state.sort || state.sort === 'relevance',
    },
    ...fields.map((sort) => ({
      label: SORT_LABELS[sort] ?? humanize(sort),
      href: hrefFor(sort),
      isCurrent: state.sort === sort,
    })),
  ]
  return {
    range: total > 0 && first <= last ? `${first}–${last}` : '0',
    current: sorts.find(({ isCurrent }) => isCurrent)?.label ?? sorts[0].label,
    sorts,
  }
}
