/**
 * Test helper: records the `where` clauses a repository sends to Drizzle.
 *
 * @module shared/__tests__/helpers/drizzle-capture
 * @remarks
 * Like `chainResolving`, but every `.where(x)` call is stored so a test can
 * render it with {@link renderWhere} and assert on the generated SQL without
 * a database. Not a test file (no `.test` suffix).
 */
import { PgDialect } from 'drizzle-orm/pg-core'
import type { SQL } from 'drizzle-orm'

/** Builds a chainable, awaitable stub that resolves to `value`. */
export const captureWhere = <T>(value: T) => {
  const wheres: SQL[] = []
  const proxy: unknown = new Proxy(() => {}, {
    get(_target, prop) {
      if (prop === 'then') {
        return (resolve: (v: T) => void, reject: (e: unknown) => void) =>
          Promise.resolve(value).then(resolve, reject)
      }
      if (prop === 'where') {
        return (clause: SQL) => {
          wheres.push(clause)
          return proxy
        }
      }
      return () => proxy
    },
    apply() {
      return proxy
    },
  })
  return { chain: proxy, wheres }
}

/** Renders a captured clause to `{ sql, params }` (Postgres dialect). */
export const renderWhere = (clause: SQL) => new PgDialect().sqlToQuery(clause)

/**
 * Whether `target` appears (by identity) anywhere inside `clause`'s chunks.
 *
 * @remarks
 * Lets a test prove a repository composed a known fragment without rendering
 * the whole clause (which fails when the db is a stub and a subquery is one).
 */
export const containsChunk = (clause: unknown, target: unknown): boolean => {
  if (clause === target) return true
  const chunks = (clause as { queryChunks?: unknown[] } | null)?.queryChunks
  if (!Array.isArray(chunks)) return false
  return chunks.some((chunk) => containsChunk(chunk, target))
}
