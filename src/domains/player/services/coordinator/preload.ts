/**
 * Pure preload helpers of the coordinator.
 *
 * @module domains/player/services/coordinator/preload
 */
import {
  PRELOAD_LEAD_SECONDS,
  PRELOAD_MIN_WINDOW_SECONDS,
  PRELOAD_SPARE_SECONDS,
} from '@player/constants'
import type { EngineSnapshot, MediaItem, QueueState } from '@player/types'

/**
 * Whether the next item should be warmed now.
 *
 * @remarks
 * True when the remaining time is under `max(crossfade + 10 s, 20 s)`.
 * Unknown durations never preload.
 */
export const shouldPreload = (
  position: number,
  duration: number,
  crossfadeSeconds: number
): boolean => {
  if (!Number.isFinite(duration) || duration <= 0) return false
  const window = Math.max(
    crossfadeSeconds + PRELOAD_LEAD_SECONDS,
    PRELOAD_MIN_WINDOW_SECONDS
  )
  return duration - position < window
}

/**
 * Whether the playing song has enough ahead to get the next one ready early.
 *
 * @remarks
 * The next video comes from a slow host: the sooner the server asks for it,
 * the more of it is there when its turn comes. A song that barely keeps up
 * keeps the line for itself until `shouldPreload`.
 */
export const canSpareLine = ({
  position,
  duration,
  buffered,
}: Pick<EngineSnapshot, 'position' | 'duration' | 'buffered'>): boolean =>
  position > 0 &&
  duration > 0 &&
  buffered >= Math.min(position + PRELOAD_SPARE_SECONDS, duration - 0.5)

/**
 * Uid that "next" would play after the current item, without applying it.
 *
 * @returns `undefined` at the end of a non-repeating queue or under repeat one
 */
export const getNextUid = (queue: QueueState): string | undefined => {
  if (queue.repeat === 'one' || queue.playOrder.length < 2) return undefined
  const upcoming = queue.playOrder[queue.cursor + 1]
  if (upcoming !== undefined) return upcoming
  return queue.repeat === 'all' ? queue.playOrder[0] : undefined
}

/**
 * Overlap, in seconds, between `current` and `upcoming`.
 *
 * @remarks
 * Only music to music crossfades, and only when the current item advances by
 * itself; everything else is a hard cut.
 *
 * @param preferenceSeconds - The user's crossfade preference
 */
export const getCrossfadeSeconds = (
  preferenceSeconds: number,
  current: MediaItem | undefined,
  upcoming: MediaItem | undefined
): number => {
  if (current?.kind !== 'music' || upcoming?.kind !== 'music') return 0
  return current.transition.autoAdvance ? preferenceSeconds : 0
}

/**
 * Whether the overlap with the next item should begin now.
 *
 * @remarks
 * Tracks shorter than twice the crossfade are hard-cut so the fade never
 * covers most of the track.
 */
export const shouldCrossfade = (
  position: number,
  duration: number,
  crossfadeSeconds: number
): boolean => {
  if (crossfadeSeconds <= 0 || !Number.isFinite(duration)) return false
  if (duration < crossfadeSeconds * 2) return false
  const remaining = duration - position
  return remaining > 0 && remaining <= crossfadeSeconds
}

/** Shortest fade the crossfade ever runs, in seconds. */
const MIN_FADE_SECONDS = 0.5

/**
 * Fade length that still fits the outgoing track.
 *
 * @remarks The incoming track can start late (a slow source still loading),
 * and a fade that outlived the outgoing track cut it off part-way down while
 * the new one was still near silent.
 * @example
 * fitFadeSeconds(6, 90.4, 92) // 1.6
 */
export const fitFadeSeconds = (
  seconds: number,
  position: number,
  duration: number
): number => {
  if (!Number.isFinite(duration) || duration <= 0) return seconds
  return Math.min(seconds, Math.max(duration - position, MIN_FADE_SECONDS))
}
