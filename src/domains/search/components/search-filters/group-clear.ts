/**
 * The "Clear" link of an applied filter group.
 *
 * @module domains/search/components/search-filters/group-clear
 */
import { SEARCH_REQUIRED_ARRAY_FACETS } from '@search/constants'
import { buildSearchPath, type SearchUrlState } from '@search/utils/search-url'
import { CLEAR_STATE_FIELD, NOT_CLEARABLE_KEYS } from './constants'
import type { FilterGroup } from './types'

/**
 * Adds `clearHref` to `group` while its filter is applied; pairs and link
 * groups already carry their own.
 */
export const withClear = (
  state: SearchUrlState,
  group: FilterGroup
): FilterGroup => {
  if (group.kind === 'pair' || group.kind === 'links') return group
  if (NOT_CLEARABLE_KEYS.has(group.name)) return group
  const field =
    CLEAR_STATE_FIELD[group.name] ?? (group.name as keyof SearchUrlState)
  const value = state[field]
  const isApplied = Array.isArray(value) ? value.length > 0 : value != null
  if (!isApplied) return group
  const cleared = SEARCH_REQUIRED_ARRAY_FACETS.has(field) ? [] : undefined
  return {
    ...group,
    clearHref: buildSearchPath({ ...state, [field]: cleared, page: 1 }),
  }
}
