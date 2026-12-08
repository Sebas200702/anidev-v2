/**
 * Bootstrap fixture for the {@link TrackProgress} component.
 *
 * @module domains/user/fixtures/track-progress
 */
import type { TrackProgressProps } from '@user/components/track-progress'

/** A third of the way through a 28-episode series. */
export const trackProgressFixture: TrackProgressProps = {
  watchedEpisodes: 9,
  totalEpisodes: 28,
  isInList: true,
}
