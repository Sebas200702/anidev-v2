/**
 * Types of {@link DocumentHead}.
 *
 * @module layouts/components/document-head/types
 */
import type { OgType } from '@utils/social-meta'

/** Page metadata the head tags are built from. */
export interface DocumentHeadProps {
  title: string
  imageUrl: string
  description: string
  url: string
  /** Keep the page out of search results (documentation surfaces). */
  noIndex?: boolean
  /** With `noIndex`: still let crawlers follow links (`noindex, follow`). */
  shouldFollowLinks?: boolean
  /** Previous / next page of a paginated listing (`rel=prev` / `rel=next`). */
  prevUrl?: string
  nextUrl?: string
  /** Open Graph object type (`og:type`); defaults to `website`. */
  ogType?: OgType
  /** Alt text of the social image; defaults to the title. */
  imageAlt?: string
}
