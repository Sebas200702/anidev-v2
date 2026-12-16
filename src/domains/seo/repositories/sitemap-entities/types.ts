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

/**
 * Where each page of an id-ordered family starts.
 *
 * `boundaries[k]` is the id of the row that closes page `k + 1` (every
 * `pageSize`-th eligible id); `hasTail` tells whether rows remain after the
 * last boundary (one more, partial page).
 */
export type SitemapPageLayout = {
  boundaries: number[]
  hasTail: boolean
}

/**
 * A large family read by id range over an index, so no page costs more than
 * the previous one (no `OFFSET`).
 */
export interface SitemapKeysetSource {
  /** One index-only pass: the id that closes each page of `pageSize` rows. */
  layout: (pageSize: number) => Promise<SitemapPageLayout>
  /**
   * Up to `limit` rows with `afterId < id <= untilId`, by id. `null` leaves a
   * side open (start / end of the family); the upper bound keeps a page inside
   * its range when the cached layout is older than the data.
   */
  after: (
    afterId: number | null,
    limit: number,
    untilId?: number | null
  ) => Promise<SitemapEntityRow[]>
}

/** A small family (producers, artists) read whole, ordered by id. */
export interface SitemapListSource {
  /** Every eligible row, ordered by id. */
  all: () => Promise<SitemapEntityRow[]>
}
