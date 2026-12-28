/**
 * Converts server subtitle tracks into player tracks.
 *
 * @module domains/player/engines/episode/languages/subtitles
 * @remarks
 * Languages and labels arrive canonical from the server (`es`, `Español`);
 * nothing is mapped here. Tracks are bound to their source: a language can
 * arrive once per provider, and only a copy timed for the file on screen is
 * sure to be in sync.
 */
import type {
  EpisodeSubtitle,
  EpisodeSubtitleTrack,
} from '@player/engines/episode/types'

/** Providers that serve one and the same file of an episode. */
export const SAME_FILE_PROVIDERS: ReadonlySet<string> = new Set([
  'nineanime',
  'justanime',
  'aniyan',
])

/** Whether a provider's track is timed for the file of the playing one. */
export const sharesFile = (provider?: string, playing?: string): boolean =>
  provider !== undefined &&
  playing !== undefined &&
  (provider === playing ||
    (SAME_FILE_PROVIDERS.has(provider) && SAME_FILE_PROVIDERS.has(playing)))

/** Lower is better: own, same file, another provider, `opensubtitles`. */
const rankOf = (provider?: string, playing?: string): number => {
  if (playing !== undefined && provider === playing) return 0
  if (sharesFile(provider, playing)) return 1
  return provider === 'opensubtitles' ? 3 : 2
}

/**
 * The server track of each language; server order (the scraper's priority)
 * breaks a tie.
 *
 * @param tracks - Server subtitle tracks
 * @param playingProvider - Provider of the source on screen
 */
export const pickSubtitleTracks = (
  tracks: readonly EpisodeSubtitleTrack[],
  playingProvider?: string
): EpisodeSubtitleTrack[] => {
  const byLanguage = new Map<string, EpisodeSubtitleTrack>()
  for (const track of tracks) {
    const held = byLanguage.get(track.language)
    if (
      !held ||
      rankOf(track.provider, playingProvider) <
        rankOf(held.provider, playingProvider)
    )
      byLanguage.set(track.language, track)
  }
  return [...byLanguage.values()]
}

/**
 * One player track per language.
 *
 * @param tracks - Server subtitle tracks
 * @param selectedLanguage - Language that starts selected, if any
 * @param playingProvider - Provider of the source on screen
 */
export const toPlayerSubtitles = (
  tracks: readonly EpisodeSubtitleTrack[],
  selectedLanguage?: string,
  playingProvider?: string
): EpisodeSubtitle[] =>
  pickSubtitleTracks(tracks, playingProvider).map((track) => ({
    src: track.url,
    srcLang: track.language,
    label: track.label?.trim() || track.language,
    default: track.language === selectedLanguage,
  }))
