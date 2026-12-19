/**
 * Stale-while-error cache shared by the people services.
 *
 * @module domains/people/cache/people-cache/cache
 */
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { stableStringify } from '@lib/cache/stable-stringify'
import type { StaleResult } from '@lib/cache/cache-store-types'

type Entity = 'character' | 'person'

const PREFIX: Record<Entity, CacheKeyPrefix> = {
  character: CacheKeyPrefix.PeopleCharacter,
  person: CacheKeyPrefix.PeoplePerson,
}

/** Builds a people cache key: `<prefix>:<view>:<stable args>`. */
export const peopleCacheKey = (entity: Entity, view: string, args: unknown) =>
  `${PREFIX[entity]}:${view}:${stableStringify(args)}`

type PeopleTtl = CacheTtl.Long | CacheTtl.Medium

const peopleCaches = {
  [CacheTtl.Long]: defineCache<unknown, [key: string]>({
    key: (key) => key,
    ttl: CacheTtl.Long,
  }),
  [CacheTtl.Medium]: defineCache<unknown, [key: string]>({
    key: (key) => key,
    ttl: CacheTtl.Medium,
  }),
}

/**
 * Serves a payload from cache with a stale fallback (`${key}:stale`).
 *
 * @param ttlSeconds - `CacheTtl.Long` for profiles, `CacheTtl.Medium` for searches and lists
 */
export const withPeopleCache = <T>(
  key: string,
  ttlSeconds: PeopleTtl,
  compute: () => Promise<T>
): Promise<StaleResult<T>> =>
  peopleCaches[ttlSeconds].wrapStale(key, compute) as Promise<StaleResult<T>>
