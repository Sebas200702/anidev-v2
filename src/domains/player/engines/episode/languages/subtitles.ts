/**
 * Converts server subtitle tracks into player tracks.
 *
 * @module domains/player/engines/episode/languages/subtitles
 * @remarks
 * Languages and labels arrive canonical from the server (`es`, `Español`);
 * nothing is mapped here. Tracks are bound to their source: a language can
 * arrive once per server, and the playing server's copy is the one in sync.
 */
import type {
  EpisodeSubtitle,
  EpisodeSubtitleTrack,
} from '@player/engines/episode/types'

/**
 * One player track per language: the playing source's, else the first in
 * server order (the scraper's priority).
 *
 * @param tracks - Server subtitle tracks
 * @param selectedLanguage - Language that starts selected, if any
 * @param playingProvider - Provider of the source on screen
 */
export const toPlayerSubtitles = (
  tracks: readonly EpisodeSubtitleTrack[],
  selectedLanguage?: string,
  playingProvider?: string
): EpisodeSubtitle[] => {
  const byLanguage = new Map<string, EpisodeSubtitleTrack>()
  for (const track of tracks) {
    const held = byLanguage.get(track.language)
    const isOwn =
      playingProvider !== undefined && track.provider === playingProvider
    if (!held || (isOwn && held.provider !== playingProvider))
      byLanguage.set(track.language, track)
  }
  return [...byLanguage.values()].map((track) => ({
    src: track.url,
    srcLang: track.language,
    label: track.label?.trim() || track.language,
    default: track.language === selectedLanguage,
  }))
}
