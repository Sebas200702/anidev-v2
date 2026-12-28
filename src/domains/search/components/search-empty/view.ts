/**
 * Copy and actions of the search page's empty state.
 *
 * @module domains/search/components/search-empty/view
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { SEARCH_QUERY_MIN_LENGTH } from '@search/constants'
import { isSearchQueryTooShort } from '@search/utils/search-page-guards'
import { buildSearchPath, type SearchUrlState } from '@search/utils/search-url'
import type { EmptyAction, EmptyView } from './types'

const buildPath = (state: SearchUrlState, over: Partial<SearchUrlState>) =>
  buildSearchPath({ ...state, ...over })

/** Bare query on its own catalog (filters and page dropped). */
const buildUnfilteredPath = (state: SearchUrlState) =>
  buildSearchPath({
    type: state.type,
    q: state.q,
    genre: [],
    status: [],
    format: [],
    page: 1,
  })

/** Widening to every catalog, when there is a query and somewhere to go. */
const getAllCatalogsActions = (
  state: SearchUrlState,
  locale?: Locale
): EmptyAction[] =>
  state.q && state.type !== 'all'
    ? [
        {
          label: translator(locale)('Search all catalogs'),
          href: buildUnfilteredPath({ ...state, type: 'all' }),
        },
      ]
    : []

const markFirstPrimary = (actions: EmptyAction[]) =>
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
  filterCount: number,
  locale?: Locale
): EmptyView => {
  const t = translator(locale)
  if (isSearchQueryTooShort(state.q))
    return {
      title: t('Keep typing'),
      text: t('Search needs at least {count} characters.', {
        count: SEARCH_QUERY_MIN_LENGTH,
      }),
      actions: [],
    }
  if (state.page > 1)
    return {
      title: t('This page is past the last result'),
      text: t('The results got shorter since this link was made.'),
      actions: markFirstPrimary([
        { label: t('Back to page 1'), href: buildPath(state, { page: 1 }) },
      ]),
    }
  if (filterCount > 0)
    return {
      title: t('Nothing matches these filters'),
      text: t('Remove a filter or two, or widen the search to every catalog.'),
      actions: markFirstPrimary([
        { label: t('Clear filters'), href: buildUnfilteredPath(state) },
        ...getAllCatalogsActions(state, locale),
      ]),
    }
  return {
    title: state.q
      ? t('No matches for “{q}”', { q: state.q })
      : t('Nothing here yet'),
    text:
      state.type === 'all'
        ? t('Nothing in any catalog. Check the spelling or try a shorter term.')
        : t(
            'Check the spelling, try a shorter term or look in other catalogs.'
          ),
    actions: markFirstPrimary(getAllCatalogsActions(state, locale)),
  }
}
