/**
 * Row and source types of the entity sitemap segments.
 *
 * @module domains/seo/repositories/sitemap-entities/types
 */

/** An entity eligible for the sitemap: its id and the name its slug comes from. */
export type SitemapEntityRow = {
  id: number
  name: string | null
}

/** Count and paged read of one entity family. */
export interface SitemapEntitySource {
  /** Number of eligible rows. */
  count: () => Promise<number>
  /** Rows `offset..offset+limit`, ordered by id. */
  page: (offset: number, limit: number) => Promise<SitemapEntityRow[]>
}
