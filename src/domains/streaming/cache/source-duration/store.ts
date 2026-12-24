/**
 * How long each source of an episode lasts, over Dragonfly.
 *
 * @module domains/streaming/cache/source-duration/store
 * @remarks
 * Fail-open: without the store every read is a miss. A source that could not
 * be measured is remembered too, for a short while, so a dead server is not
 * asked again by everybody.
 */
import { redis } from '@lib/cache/client'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import { logger } from '@utils/logger-util'

/** Same life as the links themselves. */
const KNOWN_TTL_SECONDS = 24 * 60 * 60
const UNKNOWN_TTL_SECONDS = 10 * 60
/** Stored for a source that could not be measured. */
const UNKNOWN = '0'

const keyFor = (sourceId: string) =>
  `source-duration:v${CACHE_VERSIONS.sourceDuration}:${sourceId}`

/**
 * Reads what is known about `ids`.
 *
 * @returns Seconds per source, `null` for one that could not be measured;
 * a source never asked about is missing
 */
export const getSourceDurations = async (
  ids: readonly string[]
): Promise<Map<string, number | null>> => {
  if (ids.length === 0) return new Map()
  try {
    const values = await redis.mget(ids.map(keyFor))
    return new Map(
      ids.flatMap((id, at) => {
        const value = values[at]
        return value === null || value === undefined
          ? []
          : [[id, Number(value) || null] as const]
      })
    )
  } catch (error) {
    logger.warn({ err: error }, 'Source duration read degraded (fail-open)')
    return new Map()
  }
}

/** Remembers a duration, or that there was no way to know it. */
export const setSourceDuration = async (
  id: string,
  seconds: number | undefined
): Promise<void> => {
  try {
    await redis.set(
      keyFor(id),
      seconds === undefined ? UNKNOWN : String(seconds),
      'EX',
      seconds === undefined ? UNKNOWN_TTL_SECONDS : KNOWN_TTL_SECONDS
    )
  } catch (error) {
    logger.warn({ err: error }, 'Source duration write degraded (fail-open)')
  }
}
