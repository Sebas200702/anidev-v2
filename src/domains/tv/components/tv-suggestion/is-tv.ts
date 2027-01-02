/**
 * Whether a browser runs on a television.
 *
 * @module domains/tv/components/tv-suggestion/is-tv
 * @remarks
 * Only decides whether to *offer* TV mode, so a miss costs nothing: the link
 * in the footer is always there. Browsers installed on Android TV often send a
 * plain Android user agent and cannot be told apart.
 */
const TV =
  /\b(?:smart-?tv|googletv|google tv|android tv|appletv|hbbtv|netcast|web0s|webos\.tv|tizen.+tv|bravia|crkey|roku|viera|aquos|aft[a-z]{1,4})\b/i

export const isTvBrowser = (userAgent: string): boolean => TV.test(userAgent)
