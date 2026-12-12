/**
 * Dragonfly keys for the manga chapter refresh state.
 *
 * @module domains/manga/cache/manga-source-state/keys
 */

/** Flag set while slower providers of a manga still resolve chapters. */
export const buildMangaPendingKey = (malId: number): string =>
  `manga-pending:${malId}`

/** Cooldown gate of the page-load background refresh of a manga. */
export const buildMangaRefreshCooldownKey = (malId: number): string =>
  `manga-refresh-cd:${malId}`
