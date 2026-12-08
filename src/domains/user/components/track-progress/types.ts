/**
 * Types for the {@link TrackProgress} panel.
 *
 * @module domains/user/components/track-progress/types
 */

/** Props accepted by {@link TrackProgress}. */
export interface TrackProgressProps {
  /** Episodes the viewer has watched. */
  watchedEpisodes: number
  /** Episode count of the anime; `0` when unknown (still airing). */
  totalEpisodes: number
  /** Whether the anime is in one of the viewer's lists. */
  isInList: boolean
}
