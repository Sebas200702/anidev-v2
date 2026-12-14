/**
 * @module lib/db/client
 *
 * Singleton Drizzle ORM client connected to a PostgreSQL database through
 * `node-postgres`. Used by repositories, Better Auth adapter, and any
 * server-side query path requiring typed SQL access.
 *
 * @remarks
 * Built from a lazy `pg` {@link Pool} — no TCP connection is opened at module
 * import, so the application can start even when the database is temporarily
 * unreachable. Connections are acquired on demand per query; the pool retains
 * healthy connections and transparently recovers when the database returns.
 * An `error` listener logs idle-client failures instead of letting an unhandled
 * `error` event crash the process during a DB bounce. Every connection
 * starts with {@link dbConfig.sessionOptions} (JIT off).
 *
 * @see {@link module:config/env} for `DATABASE_URL`
 * @see {@link db} for the exported Drizzle instance
 * @see {@link module:lib/db/schemas} for table definitions passed to queries
 */
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { env } from '@config/env'
import { dbConfig } from '@db/config'
import { instrumentPoolTiming } from '@lib/observability/request-timing'
import { logger } from '@utils/logger-util'

export const poolOptions = {
  connectionString: env.DATABASE_URL,
  max: dbConfig.maxConnections,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: dbConfig.connectionTimeout,
  statement_timeout: dbConfig.statementTimeout,
  options: dbConfig.sessionOptions,
}

/** Internal PostgreSQL connection pool; prefer {@link db} for queries. */
const pool = new Pool(poolOptions)

// Times every query for the per-request `Server-Timing` header.
instrumentPoolTiming(pool)

pool.on('error', (err) => {
  logger.error({ err }, 'PostgreSQL pool idle-client error')
})

/**
 * Shared Drizzle database client for repositories, auth adapter, and services.
 *
 * @remarks
 * Not wrapped with a schema generic at export site — repositories import table
 * objects from `@db/schemas` and pass them to query builders explicitly.
 *
 * @example
 * ```typescript
 * import { db } from '@db/client'
 * import { anime } from '@db/schemas/anime'
 * import { eq } from 'drizzle-orm'
 *
 * const row = await db.select().from(anime).where(eq(anime.malId, 5114))
 * ```
 *
 * @see {@link module:lib/auth/server} for Better Auth Drizzle adapter usage
 */
export const db = drizzle(pool)
