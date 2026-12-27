/**
 * Stored external links that are safe to render.
 *
 * @module domains/people/utils/external-links/util
 */

/** A link as stored. */
export interface StoredLink {
  site: string
  url: string
}

/** A link ready to render. */
export interface EntityLink {
  label: string
  href: string
}

const isWebUrl = (url: string): boolean => {
  if (!/^https?:\/\//i.test(url) || !URL.canParse(url)) return false
  const { protocol } = new URL(url)
  return protocol === 'http:' || protocol === 'https:'
}

/** Keeps the absolute `http(s)` links, one per URL, in input order. */
export const toExternalLinks = (rows: StoredLink[]): EntityLink[] => {
  const links = new Map<string, EntityLink>()
  for (const { site, url } of rows) {
    const href = url.trim()
    if (isWebUrl(href) && !links.has(href)) {
      links.set(href, { label: site, href })
    }
  }
  return [...links.values()]
}
