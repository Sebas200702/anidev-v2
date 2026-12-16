/**
 * Shared `min ≤ max` refinement for paired query bounds.
 *
 * @module shared/schemas/range-refinement
 * @remarks
 * List requests carry several inclusive ranges (`scoreMin`/`scoreMax`,
 * `yearFrom`/`yearTo`); each one is checked the same way at the request edge.
 */
import type { z } from 'zod'

/**
 * Adds a custom issue on `minKey` when both bounds are set and out of order.
 *
 * @param value - Parsed object holding both bounds
 * @param context - The `superRefine` context
 * @param minKey - Lower-bound key (receives the issue)
 * @param maxKey - Upper-bound key
 *
 * @example
 * ```typescript
 * schema.superRefine((value, context) =>
 *   refineRange(value, context, 'yearFrom', 'yearTo')
 * )
 * ```
 */
export const refineRange = <K extends string>(
  value: Partial<Record<K, number | undefined>>,
  context: z.RefinementCtx,
  minKey: K,
  maxKey: K
): void => {
  const min = value[minKey]
  const max = value[maxKey]
  if (min === undefined || max === undefined || min <= max) return

  context.addIssue({
    code: 'custom',
    path: [minKey],
    message: `${minKey} must be less than or equal to ${maxKey}`,
  })
}
