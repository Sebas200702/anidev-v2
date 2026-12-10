/**
 * Pure state of the folded filter groups (names of closed groups).
 *
 * @module domains/search/components/search-filters/collapse-state
 */

/** Stored JSON → group names; anything unexpected reads as none folded. */
export const parseCollapsed = (raw: string | null): string[] => {
  if (!raw) return []
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value)
      ? value.filter((name): name is string => typeof name === 'string')
      : []
  } catch {
    return []
  }
}

/** `names` after `group` was opened (`isOpen`) or folded. */
export const withGroupState = (
  names: readonly string[],
  group: string,
  isOpen: boolean
): string[] => {
  const others = names.filter((name) => name !== group)
  return isOpen
    ? others
    : [...others, group].filter(
        (name, index, list) => list.indexOf(name) === index
      )
}
