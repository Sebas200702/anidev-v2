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

const same = (one: unknown, other: unknown) =>
  JSON.stringify(one) === JSON.stringify(other)

/**
 * @param current - What is stored now
 * @param before - What was there before the change
 * @param left - What the change left
 * @param fallback - What applies where nothing is stored: a key stored later
 * with that value is no edit
 * @returns `before` wherever `current` still means `left`, else `current`
 */
export const mergeBack = (
  current: unknown,
  before: unknown,
  left: unknown,
  fallback?: unknown
): unknown => {
  if (same(current ?? fallback, left ?? fallback)) return before
  if (!isRecord(current) || !isBranch(before) || !isBranch(left)) return current
  const was = isRecord(before) ? before : {}
  const set = isRecord(left) ? left : {}
  const base = isRecord(fallback) ? fallback : {}
  const names = new Set(Object.keys({ ...was, ...set, ...current }))
  return Object.fromEntries(
    [...names].flatMap((name) => {
      const value = mergeBack(current[name], was[name], set[name], base[name])
      return value === undefined ? [] : [[name, value]]
    })
  )
}
