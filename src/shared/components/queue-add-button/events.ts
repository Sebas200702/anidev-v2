/**
 * Window event an add-to-queue button raises for the persistent player shell.
 *
 * @module shared/components/queue-add-button/events
 * @remarks
 * Cards and heros live outside the player, so they ask through `window`
 * instead of importing player code; the event's `detail` is a
 * {@link QueueAddRequest}. The shell answers with `preventDefault()`. A
 * click that lands before the shell has hydrated is held on `window` (the
 * latest one only) and taken by the shell when it mounts.
 */
import type { QueueAddRequest } from './request'

/** Add a song, episode or chapter, or open the picker of an anime or manga. */
export const QUEUE_ADD_EVENT = 'anidev:queue:add'

/** The event the shell receives. */
export type QueueAddEvent = CustomEvent<QueueAddRequest>

/** Where an unanswered request waits; on `window`, shared by every bundle. */
const HELD_KEY = '__anidevHeldQueueAdd'

type HeldWindow = typeof globalThis & { [HELD_KEY]?: QueueAddRequest }

/** Keeps `request` until the shell takes it. */
export const holdQueueAdd = (request: QueueAddRequest): void => {
  ;(globalThis as HeldWindow)[HELD_KEY] = request
}

/** Returns and forgets the held request, if any. */
export const takeHeldQueueAdd = (): QueueAddRequest | undefined => {
  const held = globalThis as HeldWindow
  const request = held[HELD_KEY]
  delete held[HELD_KEY]
  return request
}
