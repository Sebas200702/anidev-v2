/**
 * Detects provider "no image" art among stored image URLs.
 *
 * @module domains/media/utils/provider-placeholder/util
 */
import { PROVIDER_PLACEHOLDER_RULES } from './constants'

/**
 * Tells whether an upstream URL is a provider placeholder, never real art.
 *
 * @param src - Stored image URL
 * @returns `true` for MAL's "?" / site logo and AniList's default cover
 * @example
 * ```typescript
 * isProviderPlaceholderUrl('https://cdn.myanimelist.net/images/questionmark_23.gif?s=f7d') // true
 * ```
 */
export const isProviderPlaceholderUrl = (src: string): boolean => {
  let url: URL
  try {
    url = new URL(src)
  } catch {
    return false
  }
  const file = url.pathname.split('/').pop() ?? ''
  return PROVIDER_PLACEHOLDER_RULES.some(
    ({ host, files }) =>
      (url.hostname === host || url.hostname.endsWith(`.${host}`)) &&
      files.has(file)
  )
}
