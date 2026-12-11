/**
 * Season generator: the OP/ED of each recent season.
 *
 * @module domains/user/services/system-playlists/season
 */
import { systemPlaylistTracksRepository as catalog } from '@music/repositories/system-playlist-tracks'
import {
  SEASON_PLAYLIST_COUNT,
  SYSTEM_PLAYLIST_TRACK_LIMIT,
  seasonGeneratorKey,
} from './constants'
import type { PlaylistGenerator } from './types'

const capitalize = (value: string) =>
  `${value.charAt(0).toUpperCase()}${value.slice(1)}`

export const generateSeasonPlaylists: PlaylistGenerator = async () => {
  const seasons = await catalog.findRecentSeasons(SEASON_PLAYLIST_COUNT)
  return Promise.all(
    seasons.map(async ({ year, season }) => {
      const label = `${capitalize(season)} ${year}`
      return {
        generatorKey: seasonGeneratorKey(year, season),
        name: `Anime songs: ${label}`,
        description: `Openings and endings of the ${label} season.`,
        musicIds: await catalog.findTracksBySeason(
          year,
          season,
          SYSTEM_PLAYLIST_TRACK_LIMIT
        ),
      }
    })
  )
}
