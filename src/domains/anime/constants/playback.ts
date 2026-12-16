/**
 * Episode playback timing constants.
 *
 * @module domains/anime/constants/playback
 */

/**
 * Longest the episode page waits for the primary source of an episode with no
 * stored sources; past it the page renders with what exists and the player
 * polls for the rest.
 */
export const PRIMARY_SOURCE_WAIT_MS = 6000
