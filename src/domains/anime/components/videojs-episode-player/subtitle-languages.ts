/**
 * Labels for the subtitle language codes providers send.
 *
 * @module anime/components/videojs-episode-player/subtitle-languages
 * @remarks
 * Provider codes are not BCP 47 (`sp`, `po`, `ge`, `eng`), so they are mapped
 * here; unknown codes fall back to the raw code.
 */
import type { EpisodeSubtitleTrack } from '../episode-player/types'
import type { EpisodePlayerSubtitle } from './episode-player-types'

const LANGUAGE_LABELS: Readonly<Record<string, string>> = {
  sp: 'Español',
  es: 'Español',
  en: 'English',
  eng: 'English',
  po: 'Português',
  fr: 'Français',
  ge: 'Deutsch',
  it: 'Italiano',
  ar: 'العربية',
}

const PREFERRED_LANGUAGES = ['sp', 'es'] as const

const labelFor = (language: string): string =>
  LANGUAGE_LABELS[language] ?? language

/**
 * Converts provider subtitle tracks into player tracks: one per language
 * label (so `en` and `eng` collapse into one English track),
 * Spanish selected by default when present.
 */
export const toPlayerSubtitles = (
  tracks: readonly EpisodeSubtitleTrack[]
): EpisodePlayerSubtitle[] => {
  const seen = new Set<string>()
  const unique = tracks.filter((track) => {
    const label = labelFor(track.language)
    if (seen.has(label)) return false
    seen.add(label)
    return true
  })
  const preferred = unique.find((track) =>
    PREFERRED_LANGUAGES.includes(
      track.language as (typeof PREFERRED_LANGUAGES)[number]
    )
  )

  return unique.map((track) => ({
    src: track.url,
    srcLang: track.language,
    label: labelFor(track.language),
    default: track === preferred,
  }))
}
