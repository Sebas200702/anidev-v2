/**
 * Undoes a change of stored values without touching what was edited after it.
 *
 * @module domains/settings/components/data-panel/merge-back
 */
import { isRecord } from '@settings/utils/settings-store'

export const parse = (text: string | null): unknown => {
  try {
    return text === null ? undefined : JSON.parse(text)
  } catch {
    return undefined
  }
}

const isBranch = (value: unknown) => value === undefined || isRecord(value)

/**
 * @param current - What is stored now
 * @param before - What was there before the change
 * @param left - What the change left
 * @returns `before` wherever `current` is still `left`, else `current`
 */
export const mergeBack = (
  current: unknown,
  before: unknown,
  left: unknown
): unknown => {
  if (JSON.stringify(current) === JSON.stringify(left)) return before
  if (!isRecord(current) || !isBranch(before) || !isBranch(left)) return current
  const was = isRecord(before) ? before : {}
  const set = isRecord(left) ? left : {}
  const names = new Set(Object.keys({ ...was, ...set, ...current }))
  return Object.fromEntries(
    [...names].flatMap((name) => {
      const value = mergeBack(current[name], was[name], set[name])
      return value === undefined ? [] : [[name, value]]
    })
  )
}
