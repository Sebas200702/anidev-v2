/**
 * Whether a browser runs on a television.
 *
 * @module domains/tv/components/tv-suggestion/is-tv
 * @remarks
 * Only decides whether to *offer* TV mode, so a miss costs nothing: the link
 * in the footer is always there. Browsers on Android TV often send a plain
 * Android user agent; what gives them away is an Android that is not a phone
 * and has no touch screen.
 */
const TV =
  /\b(?:smart-?tv|googletv|google tv|android tv|appletv|hbbtv|netcast|web0s|webos\.tv|tizen.+tv|bravia|crkey|roku|viera|aquos|aft[a-z]{1,4})\b/i

const isUntouchedAndroid = (userAgent: string, touchPoints?: number) =>
  touchPoints === 0 && /android/i.test(userAgent) && !/mobile/i.test(userAgent)

export const isTvBrowser = (userAgent: string, touchPoints?: number): boolean =>
  TV.test(userAgent) || isUntouchedAndroid(userAgent, touchPoints)
