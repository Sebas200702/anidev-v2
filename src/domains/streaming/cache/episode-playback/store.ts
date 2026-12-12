/**
 * Episode playback cache over Dragonfly.
 *
 * @module domains/streaming/cache/episode-playback/store
 * @remarks
 * Fail-open: a Dragonfly outage is logged and degrades to a miss (reads) or a
 * no-op (writes). Callers fall back to resolving directly, so playback does
 * not depend on the cache being up.
 */
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'
import {
  EPISODE_PLAYBACK_MEMORY_MAX_ENTRIES,
  EPISODE_PLAYBACK_MEMORY_TTL_MS,
  EPISODE_PLAYBACK_PARTIAL_TTL_SECONDS,
  EPISODE_PLAYBACK_TTL_SECONDS,
} from './constants'
import { buildEpisodePlaybackKey } from './keys'
import type { CachedEpisodePlayback } from './types'

const memory = new Map<
  number,
  { playback: CachedEpisodePlayback; expiresAt: number }
>()

const remember = (playback: CachedEpisodePlayback): void => {
  if (memory.size >= EPISODE_PLAYBACK_MEMORY_MAX_ENTRIES) {
    const oldest = memory.keys().next().value
    if (oldest !== undefined) memory.delete(oldest)
  }
  memory.delete(playback.episodeId)
  memory.set(playback.episodeId, {
    playback,
    expiresAt: Date.now() + EPISODE_PLAYBACK_MEMORY_TTL_MS,
  })
}

const recall = (episodeId: number): CachedEpisodePlayback | undefined => {
  const entry = memory.get(episodeId)
  if (!entry) return undefined
  if (Date.now() >= entry.expiresAt) {
    memory.delete(episodeId)
    return undefined
  }
  return entry.playback
}

/** Clears the in-process fallback (intended for unit tests). */
export const resetEpisodePlaybackMemory = (): void => {
  memory.clear()
}

/**
 * Stores an episode's playback: a day when complete, a minute when partial.
 * Entries without sources are not stored (the scraper owns negative caching).
 * A short-lived in-process copy is kept as well, so a Dragonfly outage does
 * not stop a just-resolved episode from playing.
 */
export const setEpisodePlayback = async (
  playback: CachedEpisodePlayback
): Promise<void> => {
  if (playback.sources.length === 0) return
  remember(playback)
  try {
    await redis.set(
      buildEpisodePlaybackKey(playback.episodeId),
      JSON.stringify(playback),
      'EX',
      playback.complete
        ? EPISODE_PLAYBACK_TTL_SECONDS
        : EPISODE_PLAYBACK_PARTIAL_TTL_SECONDS
    )
  } catch (error) {
    logger.warn({ err: error }, 'Episode playback write degraded (fail-open)')
  }
}

/** @returns The cached entry (Redis first, then process memory), or `undefined` */
export const getCachedEpisodePlayback = async (
  episodeId: number
): Promise<CachedEpisodePlayback | undefined> => {
  try {
    const raw = await redis.get(buildEpisodePlaybackKey(episodeId))
    if (raw !== null) return JSON.parse(raw) as CachedEpisodePlayback
  } catch (error) {
    logger.warn({ err: error }, 'Episode playback read degraded (fail-open)')
  }
  return recall(episodeId)
}

/** Drops an episode's cached playback (forced refresh). Never throws. */
export const deleteEpisodePlayback = async (
  episodeId: number
): Promise<void> => {
  memory.delete(episodeId)
  try {
    await redis.del(buildEpisodePlaybackKey(episodeId))
  } catch (error) {
    logger.warn({ err: error }, 'Episode playback delete degraded (fail-open)')
  }
}
