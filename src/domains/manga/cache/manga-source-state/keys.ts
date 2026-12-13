/**
 * Dragonfly keys for the manga chapter refresh state.
 *
 * @module domains/manga/cache/manga-source-state/keys
 * @remarks
 * State is keyed by manga AND language. The wildcard scope (`*`) is a full
 * resolve of every language; a language scope is a resolve hinted to one.
 */

/** Scope of a resolve that covers every language. */
export const MANGA_ALL_LANGUAGES = '*'

/** Flag set while slower providers of a manga still resolve chapters. */
export const buildMangaPendingKey = (
  malId: number,
  language: string = MANGA_ALL_LANGUAGES
): string => `manga-pending:${malId}:${language}`

/** Cooldown gate of the background refresh of a manga language. */
export const buildMangaRefreshCooldownKey = (
  malId: number,
  language: string = MANGA_ALL_LANGUAGES
): string => `manga-refresh-cd:${malId}:${language}`
