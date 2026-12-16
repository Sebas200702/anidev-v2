/**
 * Props of the home anime banner.
 *
 * @module domains/anime/components/anime-feature-banner/types
 */
import type { AnimeFeature } from '@anime/types'

/** Props of `AnimeFeatureBanner`. */
export interface AnimeFeatureBannerProps {
  feature: AnimeFeature
  /** Id of the heading; unique on the page. */
  headingId: string
}
