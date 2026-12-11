/**
 * Records track plays.
 *
 * @module domains/music/services/music-play/service
 * @remarks
 * The same actor (user id, or IP when anonymous) replaying the same track
 * inside {@link PLAY_DEDUPE_WINDOW_SECONDS} counts once, claimed with a Redis
 * `SET NX EX`, so refreshes and double fires do not inflate popularity. Redis
 * errors fail open: the play is recorded rather than lost.
 */
import { redis } from '@lib/cache/client'
import { musicNotFound } from '@music/errors'
import {
  PLAY_DEDUPE_WINDOW_SECONDS,
  type MusicPlaySource,
} from '@music/play-constants'
import { musicRepository } from '@music/repositories/music'
import { musicPlayRepository } from '@music/repositories/music-play'
import { logger } from '@utils/logger-util'

/** One play report; `ip` identifies anonymous actors for the dedupe window. */
export interface RecordPlayInput {
  musicId: number
  userId: string | null
  ip: string
  source: MusicPlaySource
}

/** `true` when this actor already played the track inside the window. */
const isRepeat = async ({
  musicId,
  userId,
  ip,
}: RecordPlayInput): Promise<boolean> => {
  const actor = userId ? `user:${userId}` : `ip:${ip}`
  try {
    const claimed = await redis.set(
      `music-play:${actor}:${musicId}`,
      '1',
      'EX',
      PLAY_DEDUPE_WINDOW_SECONDS,
      'NX'
    )
    return claimed === null
  } catch (error) {
    logger.warn({ err: error }, 'Play dedupe degraded (fail-open)')
    return false
  }
}

export const musicPlayService = {
  /**
   * Records one play unless it repeats a recent one.
   *
   * @throws {MusicNotFoundError} When the track does not exist
   * @throws {InfraError} On database failure
   */
  async record(input: RecordPlayInput): Promise<void> {
    const { musicId, userId, source } = input
    if (!(await musicRepository.getMusicById(musicId))) {
      throw musicNotFound(musicId)
    }
    if (await isRepeat(input)) return
    await musicPlayRepository.recordPlay({ musicId, userId, source })
  },
}
