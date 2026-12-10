/**
 * Copy and actions of the search page's empty state.
 *
 * @module domains/search/components/search-empty/view
 */
import { buildSearchPath, type SearchUrlState } from '@search/utils/search-url'

/** A link button of the empty state. */
export interface EmptyAction {
  label: string
  href: string
  isPrimary?: boolean
}

/** What the empty state says and offers. */
export interface EmptyView {
  title: string
  text: string
  actions: EmptyAction[]
}

const pathOf = (state: SearchUrlState, over: Partial<SearchUrlState>) =>
  buildSearchPath({ ...state, ...over })

/** Bare query on its own catalog (filters and page dropped). */
const unfiltered = (state: SearchUrlState) =>
  buildSearchPath({
    type: state.type,
    q: state.q,
    genre: [],
    status: [],
    format: [],
    page: 1,
  })

/** Widening to every catalog, when there is a query and somewhere to go. */
const allCatalogs = (state: SearchUrlState): EmptyAction[] =>
  state.q && state.type !== 'all'
    ? [
        {
          label: 'Search all catalogs',
          href: unfiltered({ ...state, type: 'all' }),
        },
      ]
    : []

const primaryFirst = (actions: EmptyAction[]) =>
  actions.map((action, index) =>
    index === 0 ? { ...action, isPrimary: true } : action
  )

/**
 * Empty state of a page with no results: past the last page, filters that
 * match nothing, or a query nothing matches.
 *
 * @param filterCount - Applied filters (the chips on screen)
 */
export const buildEmptyView = (
  state: SearchUrlState,
  filterCount: number
): EmptyView => {
  if (state.page > 1)
    return {
      title: 'This page is past the last result',
      text: 'The results got shorter since this link was made.',
      actions: primaryFirst([
        { label: 'Back to page 1', href: pathOf(state, { page: 1 }) },
      ]),
    }
  if (filterCount > 0)
    return {
      title: 'Nothing matches these filters',
      text: 'Remove a filter or two, or widen the search to every catalog.',
      actions: primaryFirst([
        { label: 'Clear filters', href: unfiltered(state) },
        ...allCatalogs(state),
      ]),
    }
  return {
    title: state.q ? `No matches for “${state.q}”` : 'Nothing here yet',
    text:
      state.type === 'all'
        ? 'Nothing in any catalog. Check the spelling or try a shorter term.'
        : 'Check the spelling, try a shorter term or look in other catalogs.',
    actions: primaryFirst(allCatalogs(state)),
  }
}
