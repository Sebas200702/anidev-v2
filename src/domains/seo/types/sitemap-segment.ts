/**
 * Type of a sitemap segment.
 *
 * @module domains/seo/types/sitemap-segment
 */
import type { SitemapUrl } from '@seo/utils/sitemap-xml'

/** A family of pages listed in the sitemap. */
export interface SitemapSegment {
  /** File prefix: pages are served as `/sitemaps/<name>-<n>.xml`. */
  name: string
  /** Number of pages (at least 1). */
  countPages: () => Promise<number>
  /** URLs of page `n` (1-based). */
  getPage: (page: number) => Promise<SitemapUrl[]>
}
