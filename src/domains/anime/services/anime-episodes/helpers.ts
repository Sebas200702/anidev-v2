/**
 * Helpers for the anime-episodes service.
 *
 * @module domains/anime/services/anime-episodes/helpers
 */
import { animeNotFound } from '@anime/errors'
import { animeRepository } from '@anime/repositories/anime'

/**
 * Options of the services that guard their cache-miss path with
 * {@link assertAnimeExists}.
 */
export interface AnimeKnownOptions {
  /**
   * The caller already resolved this anime through the visible catalog (for
   * example the detail page), so the existence and parental-floor check is
   * skipped on a cache miss. Leave unset for any caller that has not: the
   * default keeps the `ANIME_NOT_FOUND` behavior.
   */
  animeKnown?: boolean
}

/**
 * Throws `ANIME_NOT_FOUND` when no visible anime row exists for `malId`.
 *
 * @remarks
 * Also the parental `safe` floor: an adult anime is treated as missing. Called
 * inside cache-miss `compute` paths only, so cached reads pay no extra query.
 *
 * @throws {AnimeNotFoundError} When the anime row is missing
 * @throws {InfraError} On database failure
 */
export const assertAnimeExists = async (malId: number): Promise<void> => {
  const anime = await animeRepository.getAnimeByMalId(malId)
  if (!anime) throw animeNotFound(malId)
}

/** Outcome of {@link waitWithin}. */
export type BoundedWait<T> = { timedOut: true } | { timedOut: false; value: T }

/**
 * Awaits `promise` for at most `timeoutMs`.
 *
 * @remarks
 * The promise itself is never cancelled: on timeout it keeps running (the
 * refresh keeps hydrating sources) and its eventual rejection is swallowed by
 * the race, so the caller must pass a promise that never rejects.
 *
 * @param promise - Work to wait for
 * @param timeoutMs - Upper bound in milliseconds
 */
export const waitWithin = async <T>(
  promise: Promise<T>,
  timeoutMs: number
): Promise<BoundedWait<T>> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<{ timedOut: true }>((resolve) => {
    timer = setTimeout(() => resolve({ timedOut: true }), timeoutMs)
  })
  const outcome = await Promise.race([
    promise.then((value) => ({ timedOut: false as const, value })),
    timeout,
  ])
  clearTimeout(timer)
  return outcome
}
