/**
 * Prop types of {@link HomeSearchCta}.
 *
 * @module domains/search/components/home-search-cta/types
 */

/** The anime shown beside the search field. */
export interface HomeSearchPick {
  title: string
  /** Format and year, `"Movie · 2016"`. */
  meta: string
  href: string
  bannerUrl: string
  posterUrl: string
}

/**
 * Props accepted by {@link HomeSearchCta}.
 *
 * @remarks Without a `pick` only the search side is drawn.
 */
export interface HomeSearchCtaProps {
  headingId: string
  pick?: HomeSearchPick
}
