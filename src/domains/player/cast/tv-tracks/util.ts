/**
 * The receiver draws subtitles itself, so the Cast player must not show the
 * chosen text track; its file is handed to our overlay instead.
 *
 * @module domains/player/cast/tv-tracks/util
 */
export interface TvTrack {
  trackId: number
  type: string
  trackContentId?: string
  name?: string
  language?: string
}

export function takeTextTrack(
  activeTrackIds: readonly number[] = [],
  tracks: readonly TvTrack[] = []
) {
  const texts = tracks.filter((track) => track.type === 'TEXT')
  const chosen = texts.find((track) => activeTrackIds.includes(track.trackId))
  return {
    activeTrackIds: activeTrackIds.filter(
      (id) => !texts.some((track) => track.trackId === id)
    ),
    url: chosen?.trackContentId,
    label: chosen?.name ?? chosen?.language,
  }
}
