/**
 * Short read-through cache of the answers the queue-end endpoints give.
 *
 * @module domains/user/services/queue-next/cache
 * @remarks
 * **Key format:** `queue:next:v{n}:{kind}:{id}` / `queue:similar:v{n}:{kind}:{id}`
 * (versions from `CACHE_VERSIONS`). The endpoints are public and cost a
 * database query per call, so repeated calls for one title reuse the answer
 * for {@link CacheTtl.VeryShort} seconds. An answer of "nothing" is cached too:
 * the value is wrapped so a stored `null` differs from a miss.
 */
import { cacheGet, cacheSet } from '@lib/cache'
import { CACHE_VERSIONS, CacheTtl } from '@lib/cache/config'

/** Which endpoint the answer belongs to. */
export type QueueCacheName = 'queueNext' | 'queueSimilar'

const PREFIX = { queueNext: 'queue:next', queueSimilar: 'queue:similar' }

/** Builds the key of one answer. */
export const queueCacheKey = (
  name: QueueCacheName,
  kind: string,
  id: number
): string => `${PREFIX[name]}:v${CACHE_VERSIONS[name]}:${kind}:${id}`

/** Returns the cached answer or computes and stores it. */
export const cachedQueueAnswer = async <T>(
  name: QueueCacheName,
  kind: string,
  id: number,
  compute: () => Promise<T>
): Promise<T> => {
  const key = queueCacheKey(name, kind, id)
  const hit = await cacheGet<{ value: T }>(key)
  if (hit) return hit.value
  const value = await compute()
  await cacheSet(key, { value }, { ttlSeconds: CacheTtl.VeryShort })
  return value
}
