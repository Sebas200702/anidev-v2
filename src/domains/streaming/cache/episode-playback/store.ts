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
import { mergePartialIntoComplete } from './merge'
import { cachedEpisodePlaybackSchema } from './schema'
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
 *
 * @remarks
 * A partial answer never replaces a complete entry: it is merged into it
 * (see {@linkcode mergePartialIntoComplete}) and written with the remaining
 * lifetime, so refreshing one provider neither drops the others nor extends
 * the life of their links.
 */
export const setEpisodePlayback = async (
  playback: CachedEpisodePlayback
): Promise<void> => {
  if (playback.sources.length === 0) return
  const existing = playback.complete
    ? undefined
    : await getCachedEpisodePlayback(playback.episodeId)
  if (existing?.complete) {
    await writeMerged(mergePartialIntoComplete(existing, playback))
    return
  }
  remember(playback)
  await writeEntry(
    playback,
    playback.complete
      ? ['EX', EPISODE_PLAYBACK_TTL_SECONDS]
      : ['EX', EPISODE_PLAYBACK_PARTIAL_TTL_SECONDS]
  )
}

type Expiry = ['EX', number] | ['PX', number]

const writeEntry = async (
  playback: CachedEpisodePlayback,
  [mode, amount]: Expiry
): Promise<void> => {
  try {
    const key = buildEpisodePlaybackKey(playback.episodeId)
    const value = JSON.stringify(playback)
    if (mode === 'EX') await redis.set(key, value, 'EX', amount)
    else await redis.set(key, value, 'PX', amount)
  } catch (error) {
    logger.warn({ err: error }, 'Episode playback write degraded (fail-open)')
  }
}

/** Writes a merged entry keeping the lifetime the complete one had left. */
const writeMerged = async (merged: CachedEpisodePlayback): Promise<void> => {
  remember(merged)
  let remainingMs = -1
  try {
    remainingMs = await redis.pttl(buildEpisodePlaybackKey(merged.episodeId))
  } catch {
    // Unknown lifetime: fall through to the short one.
  }
  await writeEntry(
    merged,
    remainingMs > 0
      ? ['PX', remainingMs]
      : ['EX', EPISODE_PLAYBACK_PARTIAL_TTL_SECONDS]
  )
}

/** @returns The cached entry (Redis first, then process memory), or `undefined` */
export const getCachedEpisodePlayback = async (
  episodeId: number
): Promise<CachedEpisodePlayback | undefined> => {
  try {
    const raw = await redis.get(buildEpisodePlaybackKey(episodeId))
    if (raw !== null) {
      const parsed = cachedEpisodePlaybackSchema.safeParse(JSON.parse(raw))
      if (parsed.success) return parsed.data
      logger.warn('Episode playback value has an unexpected shape (miss)')
    }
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
