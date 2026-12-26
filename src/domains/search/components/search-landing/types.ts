/**
 * Types of the search landing component.
 *
 * @module domains/search/components/search-landing/types
 */
import type { SearchType } from '@search/utils/search-url'

/** A labelled link of the landing. */
export interface LandingLink {
  label: string
  href: string
  /** Catalog name shown beside the label. */
  scope?: string
  /** Formatted count with its unit (`30,561 titles`). */
  count?: string
  /** Catalog of the link (tiles pick their glyph from it). */
  type?: SearchType
  /** Thumbnail of the link. */
  imageUrl?: string
  /** Artwork of a catalog tile. */
  art?: string[]
}
