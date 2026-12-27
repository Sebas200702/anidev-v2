/**
 * Public exports for the music showcase unit.
 *
 * @module domains/music/showcase
 */
import { artistShowcaseEntries } from './entries-artist'
import { musicLandingEntries } from './entries-landing'

export const musicShowcaseEntries = [
  ...musicLandingEntries,
  ...artistShowcaseEntries,
]
