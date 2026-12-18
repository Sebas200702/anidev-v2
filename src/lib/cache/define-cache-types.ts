/**
 * Types for the `defineCache` factory.
 *
 * @module lib/cache/define-cache-types
 */
import type { StaleResult, WithCacheOptions } from './cache-store-types'
import type { CacheVersionName } from './versions'
import type { CacheTtl } from './ttl'

/** Identifier of the default `<prefix>[:v<N>]:<id>` key form. */
export type CacheId = number | string

/** Arguments of the default key form. */
export type CacheIdArgs = [id: CacheId]

/** Expiry shared by both definition forms. */
interface CacheTiming {
  /** Fresh-entry TTL. */
  ttl: CacheTtl
  /** TTL of the `${key}:stale` snapshot (default {@link CacheTtl.Stale}). */
  staleTtl?: CacheTtl
}

/** Definition whose key is `<prefix>:v<version>:<id>` (no `:v` segment without `version`). */
export interface PrefixedCacheConfig extends CacheTiming {
  prefix: string
  version?: CacheVersionName
}

/** Definition with a hand-built key for multi-part or non-standard layouts. */
export interface KeyedCacheConfig<A extends unknown[]> extends CacheTiming {
  key: (...args: A) => string
}

/** Read-through options forwarded as-is to `withCache` / `withStaleCache`. */
export interface CacheWrapOptions<T> {
  /** Invalid cached or stale entries count as a miss; an invalid computed value is not stored. */
  schema?: NonNullable<WithCacheOptions<T>['schema']>
  /** When it returns `false` the computed value is returned but not stored. */
  shouldCache?: (result: T) => boolean
}

/** The read-through helpers of a definition. */
export interface CacheWrappers<T, A extends unknown[]> {
  /** Read-through via `withCache`. */
  wrap: (...args: [...A, () => Promise<T>]) => Promise<T>
  /** Read-through via `withStaleCache`, serving the stale snapshot on infra failure. */
  wrapStale: (...args: [...A, () => Promise<T>]) => Promise<StaleResult<T>>
}

/** Typed accessors of one cached payload. Key arguments come first, the payload or compute last. */
export interface CacheDefinition<T, A extends unknown[]> {
  key: (...args: A) => string
  /** Key of the last-known-good snapshot read by `wrapStale`. */
  staleKey: (...args: A) => string
  get: (...args: A) => Promise<T | null>
  set: (...args: [...A, T]) => Promise<void>
  /** Read-through via `withCache`. */
  wrap: CacheWrappers<T, A>['wrap']
  /** Read-through via `withStaleCache`, serving the stale snapshot on infra failure. */
  wrapStale: CacheWrappers<T, A>['wrapStale']
  /**
   * `wrap` / `wrapStale` with `schema` / `shouldCache` applied; options may close over
   * per-call state (build them inside the call).
   */
  with: (options: CacheWrapOptions<T>) => CacheWrappers<T, A>
}
