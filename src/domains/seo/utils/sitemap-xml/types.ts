/**
 * Types of the sitemap XML builders.
 *
 * @module domains/seo/utils/sitemap-xml/types
 */

/** One sitemap entry: a URI-encoded site-relative path starting with `/`. */
export interface SitemapUrl {
  path: string
  /** W3C date (`YYYY-MM-DD`) of the last change; omitted when unknown. */
  lastmod?: string
}
