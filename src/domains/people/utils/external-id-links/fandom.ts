/**
 * Fandom article ids, as Wikidata P6262 writes them: `wiki:Article_Title`,
 * with an optional language (`es.wiki:Title`).
 *
 * @module domains/people/utils/external-id-links/fandom
 */

/** A subdomain made of letters, digits and hyphens, then a title. */
export const FANDOM_ID = /^(?:[a-z]{2,3}\.)?[a-z0-9-]{1,60}:[^:#?\\][^#?\\]*$/i

/** The article URL; `''` for a title that would leave the wiki path. */
export const fandomUrl = (id: string): string => {
  const split = id.indexOf(':')
  const parts = id.slice(0, split).toLowerCase().split('.')
  const [wiki, language] = [parts.pop(), parts.pop()]
  const title = id.slice(split + 1).replaceAll(' ', '_')
  if (title.split('/').some((part) => part === '.' || part === '..')) return ''
  const path = encodeURIComponent(title)
    .replaceAll('%2F', '/')
    .replaceAll('%3A', ':')
  const prefix = language ? `/${language}` : ''
  return `https://${wiki}.fandom.com${prefix}/wiki/${path}`
}
