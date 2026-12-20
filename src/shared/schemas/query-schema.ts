/**
 * Zod helpers for values that arrive as raw query-string text.
 *
 * @module shared/schemas/query-schema
 * @remarks
 * `z.coerce.number()` turns `''` into `0` and `z.coerce.boolean()` turns
 * `'false'` into `true`; these helpers avoid both traps.
 */
import { z } from 'zod'
import { INT32_MAX } from './constants'

const isBlankString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() === ''

/**
 * Wraps a number schema so a blank string (`''`, `'  '`) counts as missing.
 *
 * @param schema - Number schema (usually `z.coerce.number()…optional()` or `.default()`)
 * @example
 * ```typescript
 * queryNumber(z.coerce.number().int().min(1).default(1)).parse('') // 1
 * ```
 */
export const queryNumber = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (isBlankString(value) ? undefined : value), schema)

const BOOLEAN_QUERY_VALUES: Record<string, boolean> = {
  true: true,
  '1': true,
  false: false,
  '0': false,
}

/**
 * Optional boolean query param: `true`/`1` → `true`, `false`/`0` → `false`.
 * Blank means missing; anything else fails validation.
 */
export const queryBoolean = () =>
  z.preprocess((value) => {
    if (typeof value !== 'string') return value
    const normalized = value.trim().toLowerCase()
    if (normalized === '') return undefined
    return normalized in BOOLEAN_QUERY_VALUES
      ? BOOLEAN_QUERY_VALUES[normalized]
      : value
  }, z.boolean().optional())

/**
 * Trimmed query-string text without control characters (NUL and friends,
 * which Postgres rejects), at least `min` and at most `max` characters.
 */
export const queryText = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((value) => !/\p{Cc}/u.test(value), {
      message: 'Must not contain control characters',
    })

/** Positive integer id that fits a Postgres `integer` column. */
export const int32IdSchema = z.coerce.number().int().positive().max(INT32_MAX)
