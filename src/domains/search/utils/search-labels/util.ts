/**
 * Fallback label of a stored value or slug.
 *
 * @module domains/search/utils/search-labels/util
 */

/**
 * Sentence-cases a stored value or slug.
 *
 * @example
 * humanize('light_novel') // 'Light novel'
 * humanize('voice-actor') // 'Voice actor'
 */
export const humanize = (value: string): string => {
  const text = value.replaceAll(/[_-]/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}
