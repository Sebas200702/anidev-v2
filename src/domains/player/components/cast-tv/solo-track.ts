/**
 * A queued song, worded for the TV.
 *
 * @module domains/player/components/cast-tv/solo-track
 */
import type { TvQueueItem, TvTrack } from '@player/cast/protocol'

/** @returns `undefined` when the item is not a song */
export const soloTrack = (
  { media, title, subtitle, artworkUrl }: TvQueueItem,
  isVideo: boolean,
  next: TvTrack['next']
): TvTrack | undefined => {
  if (media.kind !== 'music') return undefined
  const { musicId, versionId, themeLabel, animeTitle, animeId } = media
  const label = [themeLabel, animeTitle].filter(Boolean).join(' · ')
  return {
    title,
    artist: subtitle,
    label: label.slice(0, 200) || undefined,
    coverUrl: artworkUrl,
    backdropUrl: animeId ? `/media/anime/${animeId}/banner` : undefined,
    musicId,
    versionId,
    isVideo,
    next,
  }
}
