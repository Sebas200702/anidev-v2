/**
 * Prop types of {@link HomeSearchCta}.
 *
 * @module domains/search/components/home-search-cta/types
 */
import type { HomePoster } from '@search/utils/home-poster-wall'

/**
 * Props accepted by {@link HomeSearchCta}.
 *
 * @remarks `posters` come from the page's own shelves
 * ({@link pickHomePosterWall}); missing slots show the poster placeholder.
 */
export interface HomeSearchCtaProps {
  headingId: string
  posters: readonly HomePoster[]
}
