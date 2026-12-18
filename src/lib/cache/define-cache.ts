/**
 * @module lib/cache/define-cache
 *
 * One-line cache definitions over the existing primitives, so domain cache files and
 * services stop hand-wiring `cacheGet`/`cacheSet`/`withStaleCache`.
 */
import { cacheGet, cacheSet } from './cache-primitives'
import { withCache, withStaleCache } from './cache-store'
import type {
  CacheDefinition,
  CacheIdArgs,
  CacheWrapOptions,
  CacheWrappers,
  KeyedCacheConfig,
  PrefixedCacheConfig,
} from './define-cache-types'
import { CacheTtl } from './ttl'
import { CACHE_VERSIONS } from './versions'

const buildKey = (
  config: PrefixedCacheConfig | KeyedCacheConfig<never[]>
): ((...args: unknown[]) => string) => {
  if ('key' in config) return config.key as (...args: unknown[]) => string
  const { prefix, version } = config
  const head =
    version === undefined ? prefix : `${prefix}:v${CACHE_VERSIONS[version]}`
  return (id) => `${head}:${id}`
}

/**
 * Defines a cache of `T`; keys are `<prefix>[:v<N>]:<id>` or built by `config.key`.
 *
 * @example
 * ```ts
 * const staffCache = defineCache<AnimeStaff[]>({
 *   prefix: CacheKeyPrefix.AnimeStaff, version: 'animeStaff', ttl: CacheTtl.Long,
 * })
 * const { value } = await staffCache.wrapStale(malId, () => load(malId))
 * ```
 */
export function defineCache<T>(
  config: PrefixedCacheConfig
): CacheDefinition<T, CacheIdArgs>
export function defineCache<T, A extends unknown[]>(
  config: KeyedCacheConfig<A>
): CacheDefinition<T, A>
export function defineCache<T>(
  config: PrefixedCacheConfig | KeyedCacheConfig<unknown[]>
): CacheDefinition<T, unknown[]> {
  const key = buildKey(config)
  const staleKey = (...args: unknown[]) => `${key(...args)}:stale`
  const staleTtl = config.staleTtl ?? CacheTtl.Stale
  const split = (args: unknown[]) => ({
    ids: args.slice(0, -1),
    last: args[args.length - 1],
  })

  const get = (...args: unknown[]) => cacheGet<T>(key(...args))
  const set = (...args: unknown[]) => {
    const { ids, last } = split(args)
    return cacheSet<T>(key(...ids), last as T, { ttlSeconds: config.ttl })
  }

  const wrappers = (
    options: CacheWrapOptions<T>
  ): CacheWrappers<T, unknown[]> => ({
    wrap: (...args) => {
      const { ids, last } = split(args)
      return withCache<T>({
        ...options,
        key: key(...ids),
        getCache: () => get(...ids),
        setCache: (_, value) => set(...ids, value),
        compute: last as () => Promise<T>,
      })
    },
    wrapStale: (...args) => {
      const { ids, last } = split(args)
      return withStaleCache<T>({
        ...options,
        key: key(...ids),
        staleKey: staleKey(...ids),
        getCache: () => get(...ids),
        getStaleCache: (stale) => cacheGet<T>(stale),
        setCache: (_, value) => set(...ids, value),
        setStaleCache: (stale, value) =>
          cacheSet(stale, value, { ttlSeconds: staleTtl }),
        compute: last as () => Promise<T>,
      })
    },
  })

  return { key, staleKey, get, set, ...wrappers({}), with: wrappers }
}
