/**
 * Window event an add-to-queue button raises for the persistent player shell.
 *
 * @module shared/components/queue-add-button/events
 * @remarks
 * Cards and heros live outside the player, so they ask through `window`
 * instead of importing player code; the event's `detail` is a
 * {@link QueueAddRequest}.
 */
import type { QueueAddRequest } from './request'

/** Add a song, episode or chapter, or open the picker of an anime or manga. */
export const QUEUE_ADD_EVENT = 'anidev:queue:add'

/** The event the shell receives. */
export type QueueAddEvent = CustomEvent<QueueAddRequest>
