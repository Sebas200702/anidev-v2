/**
 * Detects provider "no image" art among stored image URLs.
 *
 * @module domains/media/utils/provider-placeholder/util
 */
import { PROVIDER_PLACEHOLDER_RULES } from './constants'

/** Files of one provider; `host` matches as a suffix of the URL host. */
export type ProviderFileRule = {
  host: string
  files: ReadonlySet<string>
}

/**
 * Whether `src` is one of the listed files of its host.
 *
 * @param src - Stored image URL
 */
export const matchesProviderFile = (
  src: string,
  rules: ReadonlyArray<ProviderFileRule>
): boolean => {
  let url: URL
  try {
    url = new URL(src)
  } catch {
    return false
  }
  const file = url.pathname.split('/').pop() ?? ''
  return rules.some(
    ({ host, files }) =>
      (url.hostname === host || url.hostname.endsWith(`.${host}`)) &&
      files.has(file)
  )
}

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
export const isProviderPlaceholderUrl = (src: string): boolean =>
  matchesProviderFile(src, PROVIDER_PLACEHOLDER_RULES)
