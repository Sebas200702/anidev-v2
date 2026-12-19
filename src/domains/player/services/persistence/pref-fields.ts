/**
 * Field-level validators shared by the preference sanitizers.
 *
 * @module domains/player/services/persistence/pref-fields
 */

export type Raw = Record<string, unknown>

const TAG = /^[a-z]{2,3}(-[A-Za-z0-9]{2,4})?$|^auto$|^ask$/

export const num = (
  value: unknown,
  min: number,
  max: number,
  fallback: number
) =>
  typeof value === 'number' && value >= min && value <= max ? value : fallback
export const bool = (value: unknown, fallback: boolean) =>
  typeof value === 'boolean' ? value : fallback
export const tag = (value: unknown, fallback: string) =>
  typeof value === 'string' && TAG.test(value) ? value : fallback

export const oneOf = <T extends string | number>(
  value: unknown,
  options: readonly T[],
  fallback: T
): T => options.find((option) => option === value) ?? fallback
