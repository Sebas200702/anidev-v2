/**
 * Reads numeric and string bounds off a Zod schema's checks.
 *
 * @module shared/content/api-docs/bounds
 */
import type { z } from 'zod'

type Node = z.core.$ZodType & {
  def: Record<string, unknown> & { type: string }
}

export const checksOf = (node: Node): Record<string, unknown>[] =>
  ((node.def.checks as { _zod: { def: Record<string, unknown> } }[]) ?? []).map(
    (check) => check._zod.def
  )

export const numberBounds = (node: Node, integer: boolean) => {
  let min: number | undefined
  let max: number | undefined
  for (const check of checksOf(node)) {
    const value = check.value as number
    if (check.check === 'greater_than') {
      min = check.inclusive ? value : integer ? value + 1 : value
    }
    if (check.check === 'less_than') max = value
  }
  if (min !== undefined && max !== undefined) return `${min} to ${max}`
  if (min !== undefined) return `min ${min}`
  if (max !== undefined) return `max ${max}`
  return undefined
}

export const stringBounds = (node: Node) => {
  let min: number | undefined
  let max: number | undefined
  for (const check of checksOf(node)) {
    if (check.check === 'min_length') min = check.minimum as number
    if (check.check === 'max_length') max = check.maximum as number
  }
  if (min !== undefined && max !== undefined) return `${min} to ${max} chars`
  if (max !== undefined) return `max ${max} chars`
  if (min !== undefined) return `min ${min} chars`
  return undefined
}
