/**
 * Props of the home clear-art spotlight.
 *
 * @module domains/anime/components/anime-spotlight/types
 */
import type { AnimeFeature } from '@anime/types'

/** Props of `AnimeSpotlight`. */
export interface AnimeSpotlightProps {
  feature: AnimeFeature
  /** Id of the heading; unique on the page. */
  headingId: string
}
