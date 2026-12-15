/**
 * Add-to-queue button shared by cards, heros and episode / chapter rows.
 *
 * @module shared/components/queue-add-button
 * @see {@link QueueAddButton}
 */
export { default as QueueAddButton } from './queue-add-button.astro'
export { QUEUE_ADD_EVENT } from './events'
export type { QueueAddEvent } from './events'
export { readQueueAddRequest, toQueueAddAttributes } from './request'
export type * from './request'
