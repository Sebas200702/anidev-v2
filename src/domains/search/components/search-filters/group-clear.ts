/**
 * The "Clear" link of an applied filter group.
 *
 * @module domains/search/components/search-filters/group-clear
 */
import { buildSearchPath, type SearchUrlState } from '@search/utils/search-url'
import type { FilterGroup } from './types'

/** State field behind a URL key, where they differ. */
const STATE_FIELD: Readonly<Record<string, keyof SearchUrlState>> = {
  score: 'scoreMin',
}

/** URL keys the panel shows but never clears (the sort is not a filter). */
const NOT_CLEARABLE = new Set(['sort'])

/** genre/status/format are required arrays; the rest drop to `undefined`. */
const REQUIRED_ARRAYS = new Set(['genre', 'status', 'format'])

/**
 * Adds `clearHref` to `group` while its filter is applied; pairs and link
 * groups already carry their own.
 */
export const withClear = (
  state: SearchUrlState,
  group: FilterGroup
): FilterGroup => {
  if (group.kind === 'pair' || group.kind === 'links') return group
  if (NOT_CLEARABLE.has(group.name)) return group
  const field = STATE_FIELD[group.name] ?? (group.name as keyof SearchUrlState)
  const value = state[field]
  const isApplied = Array.isArray(value) ? value.length > 0 : value != null
  if (!isApplied) return group
  const cleared = REQUIRED_ARRAYS.has(field) ? [] : undefined
  return {
    ...group,
    clearHref: buildSearchPath({ ...state, [field]: cleared, page: 1 }),
  }
}
