/**
 * Props of the artist page components.
 *
 * @module domains/music/components/artist-details/types
 */
import type { ArtistDetail } from '@music/types'
import type { ArtistPageSections } from '@music/utils/load-artist-page'
import type { ArtistTab } from '@music/utils/artist-page-tab'
import type { ResolvedLinks } from '@utils/rich-text'

/** Props of {@link ArtistDetails}. */
export interface ArtistDetailsProps {
  /** Active tab. */
  tab: ArtistTab
  /** Canonical slug, for the tab links. */
  slug: string
  artist: ArtistDetail
  /** Lists the active tab shows; a `null` list hides its section and tab. */
  sections: ArtistPageSections
  /** `?page=` of the active full tab (1 on the overview). */
  page: number
  /** AniDev pages of the catalog links of the biography, resolved by the page. */
  descriptionLinks?: ResolvedLinks
  /** Some shown facts come from TMDB, which must be credited. */
  isTmdbSourced?: boolean
}
