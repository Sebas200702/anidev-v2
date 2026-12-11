/**
 * Dragonfly keys for the shared source refresh state.
 *
 * @module domains/streaming/cache/source-refresh-state/keys
 */

/** Flag set while slower providers of an episode still resolve. */
export const buildPlaybackPendingKey = (episodeId: number): string =>
  `src-pending:${episodeId}`

/** Cooldown gate of the page-load background refresh of an episode. */
export const buildRefreshCooldownKey = (episodeId: number): string =>
  `src-refresh-cd:${episodeId}`
