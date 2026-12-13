/**
 * Coordinator constants.
 *
 * @module domains/player/services/coordinator/constants
 */

/**
 * Consecutive failed items after which playback stops instead of skipping to
 * the next one. Without a cap one broken source would chain through the whole
 * queue (and the follow rule would navigate the page along) to its last item.
 */
export const MAX_AUTO_SKIPS = 3
