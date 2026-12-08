/**
 * Escapes user input for use inside a SQL `LIKE` / `ILIKE` pattern.
 *
 * @module shared/utils/string/escape-like-pattern
 */

/**
 * Backslash-escapes `\`, `%` and `_` so they match literally.
 *
 * @param value - Raw search term
 * @returns The term safe to wrap in `%…%` (Postgres' default escape is `\`)
 *
 * @remarks
 * The backslash is escaped first so the escapes added for `%` and `_` are not
 * doubled.
 *
 * @example
 * ```ts
 * escapeLikePattern('100%_pure') // '100\\%\\_pure'
 * ```
 */
export const escapeLikePattern = (value: string): string =>
  value.replaceAll(/[\\%_]/g, String.raw`\$&`)
