/**
 * Escapes `LIKE`/`ILIKE` wildcards in user input.
 *
 * @module shared/utils/string/escape-like-util
 */

/**
 * Escapes `\`, `%` and `_` so user input matches literally inside a
 * `LIKE`/`ILIKE` pattern (PostgreSQL's default escape character is `\`).
 *
 * @param value - Raw user text
 * @returns Text safe to wrap as `%${value}%`
 *
 * @example
 * ```typescript
 * escapeLike('100%_done') // '100\\%\\_done'
 * ```
 */
export const escapeLike = (value: string): string =>
  value.replace(/[\\%_]/g, (character) => `\\${character}`)
