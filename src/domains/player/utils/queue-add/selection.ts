/**
 * Checklist selection of the add-to-queue picker.
 *
 * @module domains/player/utils/queue-add/selection
 * @remarks
 * A plain click toggles one row; a shift-click toggles every row between the
 * previous click (the anchor) and this one to the new state of this one, so
 * "episodes 10 to 24" takes two clicks.
 */

/**
 * @param selected - Chosen keys
 * @param keys - Every key, in list order
 * @param key - Clicked row
 * @param anchor - Previously clicked row, for a range click
 * @returns A new selection
 */
export const toggleSelection = (
  selected: ReadonlySet<string>,
  keys: readonly string[],
  key: string,
  anchor?: string
): Set<string> => {
  const next = new Set(selected)
  const isOn = !selected.has(key)
  const from = anchor === undefined ? -1 : keys.indexOf(anchor)
  const to = keys.indexOf(key)
  const range =
    from < 0 || to < 0
      ? [key]
      : keys.slice(Math.min(from, to), Math.max(from, to) + 1)
  for (const entry of range) {
    if (isOn) next.add(entry)
    else next.delete(entry)
  }
  return next
}
