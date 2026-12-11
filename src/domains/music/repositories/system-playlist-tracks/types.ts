/**
 * Row shapes of the system-playlist track queries.
 *
 * @module domains/music/repositories/system-playlist-tracks/types
 */

/** A broadcast season that has playable tracks. */
export interface SeasonTrackGroup {
  year: number
  season: string
  trackCount: number
}

/** A genre or artist with how many playable tracks it covers. */
export interface TrackGroup {
  id: number
  name: string
  trackCount: number
}
