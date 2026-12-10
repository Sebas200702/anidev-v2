/**
 * Constants of the search filter panel.
 *
 * @module domains/search/components/search-filters/constants
 */
import type { SearchUrlState } from '@search/utils/search-url'
import type { FilterOption } from './types'

/** The leading "no value" option of a segment. */
export const ANY_OPTION: FilterOption = {
  value: '',
  label: 'Any',
  checked: false,
}

/** Chips a long list filter shows before folding the rest. */
export const SHOWN_OPTIONS = 7

/** State field behind a URL key, where they differ. */
export const CLEAR_STATE_FIELD: Readonly<Record<string, keyof SearchUrlState>> =
  {
    score: 'scoreMin',
  }

/** URL keys the panel shows but never clears (the sort is not a filter). */
export const NOT_CLEARABLE_KEYS: ReadonlySet<string> = new Set(['sort'])

/** genre/status/format are required arrays; the rest drop to `undefined`. */
export const REQUIRED_ARRAY_KEYS: ReadonlySet<string> = new Set([
  'genre',
  'status',
  'format',
])

/** Native `<details>` of each foldable filter group. */
export const FILTER_GROUP_SELECTOR = 'details[data-filter-group]'

/** From this viewport the sheet is the sidebar (Tailwind `md`). */
export const SIDEBAR_MEDIA_QUERY = '(min-width: 48rem)'
