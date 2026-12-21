/**
 * Builds the `<meta name="description">` text of a page.
 *
 * @module domains/seo/utils/meta-description/util
 */

import { stripTags, trimTrailingSeparators, unwrapMarkdownLinks } from './strip'

/** Longest description we emit, ellipsis included. */
export const META_DESCRIPTION_MAX = 155

/** Placeholder the catalog stores when a title has no synopsis. */
const PLACEHOLDER = 'no synopsis available'

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#039;': "'",
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
}

const cleanText = (raw: string): string => {
  const plain = stripTags(raw, ' ')
    .replace(/&(?:amp|lt|gt|quot|apos|nbsp|#0?39);/g, (e) => ENTITIES[e] ?? e)
    .replace(/~!.*?!~/gs, ' ')
    .replace(/\[Written by [^\]]*\]/gi, ' ')
    .replace(/\((?:Source|Sources): [^)]*\)/gi, ' ')
  return unwrapMarkdownLinks(plain)
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/\s+/g, ' ')
    .trim()
}

const truncate = (text: string): string => {
  if (text.length <= META_DESCRIPTION_MAX) return text
  const room = META_DESCRIPTION_MAX - 1
  const head = text.slice(0, room + 1)
  const space = head.lastIndexOf(' ')
  const cut = space > 0 ? head.slice(0, space) : text.slice(0, room)
  return `${trimTrailingSeparators(cut)}…`
}

const isUsable = (text: string): boolean =>
  text !== '' && text.toLowerCase().replace(/\.$/, '') !== PLACEHOLDER

/**
 * Clean, word-boundary-trimmed description of at most 155 characters.
 *
 * @remarks Strips HTML, markdown, spoiler fragments and MAL boilerplate
 * (`[Written by MAL Rewrite]`, `(Source: …)`), collapses whitespace and
 * trims on a word boundary with `…`. An empty text or the catalog's
 * `No synopsis available.` placeholder yields `fallback`.
 * @param text - Raw synopsis / about text
 * @param fallback - Type-specific description used when `text` has nothing
 * @example
 * ```typescript
 * buildMetaDescription('<p>A crew…</p>', 'Watch it on AniDev.')
 * ```
 */
export const buildMetaDescription = (
  text: string | null | undefined,
  fallback: string
): string => {
  const cleaned = cleanText(text ?? '')
  return truncate(isUsable(cleaned) ? cleaned : cleanText(fallback))
}
