/**
 * The default order of `sort()`, spelled out: by UTF-16 code unit, the same on
 * every machine.
 *
 * @module shared/utils/code-unit-order
 */
export const byCodeUnit = (a: string, b: string): number => {
  if (a === b) return 0
  return a < b ? -1 : 1
}
