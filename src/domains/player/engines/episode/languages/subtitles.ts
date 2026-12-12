/**
 * Converts server subtitle tracks into player tracks.
 *
 * @module domains/player/engines/episode/languages/subtitles
 * @remarks
 * Languages and labels arrive canonical from the server (`es`, `Español`);
 * nothing is mapped here.
 */
import type { EpisodeSubtitle, EpisodeSubtitleTrack } from '../types'

/**
 * One player track per language.
 *
 * @param tracks - Server subtitle tracks
 * @param selectedLanguage - Language that starts selected, if any
 */
export const toPlayerSubtitles = (
  tracks: readonly EpisodeSubtitleTrack[],
  selectedLanguage?: string
): EpisodeSubtitle[] => {
  const seen = new Set<string>()
  return tracks
    .filter(({ language }) => {
      if (seen.has(language)) return false
      seen.add(language)
      return true
    })
    .map((track) => ({
      src: track.url,
      srcLang: track.language,
      label: track.label?.trim() || track.language,
      default: track.language === selectedLanguage,
    }))
}
