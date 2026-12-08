/**
 * Detects Postgres foreign key violations (`23503`) behind driver wrappers.
 *
 * @module domains/user/utils/foreign-key-violation/util
 * @remarks
 * Drizzle wraps the `pg` error in a `DrizzleQueryError` and keeps it on
 * `cause`, so the SQLSTATE is looked up along the cause chain.
 */
import {
  ANIME_FK_MARKER,
  EPISODE_FK_MARKER,
  PG_FOREIGN_KEY_VIOLATION,
} from './constants'

export type ForeignKeyTarget = 'anime' | 'episode' | 'unknown'

const MAX_CAUSE_DEPTH = 4

/**
 * Resolves which referenced table a `23503` error points at.
 *
 * @param error - Anything thrown by a Drizzle query
 * @returns The violated target, or `undefined` when it is not a FK violation
 */
export const getForeignKeyTarget = (
  error: unknown
): ForeignKeyTarget | undefined => {
  let current: unknown = error
  for (let depth = 0; depth < MAX_CAUSE_DEPTH; depth++) {
    if (typeof current !== 'object' || current === null) return undefined
    const { code, constraint, cause } = current as {
      code?: unknown
      constraint?: unknown
      cause?: unknown
    }
    if (code === PG_FOREIGN_KEY_VIOLATION) {
      const name = typeof constraint === 'string' ? constraint : ''
      if (name.includes(EPISODE_FK_MARKER)) return 'episode'
      if (name.includes(ANIME_FK_MARKER)) return 'anime'
      return 'unknown'
    }
    current = cause
  }
  return undefined
}
