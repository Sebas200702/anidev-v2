/**
 * Releases the server-side bookkeeping of a finished batch (S29): the
 * pending marker of its minute and one slot of the per-IP queue counter.
 * A requeued batch keeps both.
 *
 * @module scripts/scene-index/crowd-release
 */
import { ipQueueKey, pendingKey } from '@search/services/scene-crowd/constants'
import type { CrowdEntry } from './crowd-types'

/** The `redis` calls the release needs (mocked in tests). */
export interface ReleaseRedis {
  del(...keys: string[]): Promise<unknown>
  decr(key: string): Promise<number>
}

export const releaseBatch = async (
  r: ReleaseRedis,
  entry: Pick<CrowdEntry, 'animeId' | 'episode' | 'startMs' | 'ipHash'>
): Promise<void> => {
  const ipq = ipQueueKey(entry.ipHash)
  await r
    .del(pendingKey(entry.animeId, entry.episode, entry.startMs))
    .catch(() => undefined)
  const left = await r.decr(ipq).catch(() => 0)
  if (left < 0) await r.del(ipq).catch(() => undefined)
}
