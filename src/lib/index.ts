/**
 * @module lib
 *
 * Top-level infrastructure barrel re-exporting authentication, caching,
 * database, and monitoring modules. Provides a single import path for shared
 * cross-cutting concerns used by domain services, API routes, and middleware.
 *
 * @remarks
 * Import from `@lib` when a module needs multiple infrastructure pieces (e.g.
 * auth + db). Import from `@lib/auth`, `@lib/cache`, `@lib/db`, or
 * `@lib/monitoring` directly when you only need one subsystem — this improves
 * tree-shaking clarity and avoids pulling unused schema symbols into bundles.
 *
 * **Re-exports:**
 * - `./ai` — typed agents over the free AI providers
 * - `./auth` — Better Auth server instance and session types
 * - `./cache` — Redis client, TTL presets, and read-through helpers
 * - `./db` — Drizzle client, connection tuning, and all schema tables
 * - `./monitoring` — Sentry initialization for server, Astro, and React
 *
 * @see {@link module:lib/auth} for authentication
 * @see {@link module:lib/cache} for Redis caching
 * @see {@link module:lib/db} for database access
 * @see {@link module:lib/monitoring} for error reporting
 */

export { auth } from './auth'
export type { Auth, Session, User } from './auth'
export { cacheGet, cacheSet, cacheDel, withCache } from './cache'
export { CacheKeyPrefix, CacheTtl } from './cache'
export { defineAgent, isAiAvailable } from './ai'
export { db } from './db'
export { dbConfig } from './db'
export {
  initServerSentry,
  initAstroSentry,
  wrapReactComponentWithSentry,
} from './monitoring'
// Schema tables are available via @lib/db/schemas or individual schema files.
