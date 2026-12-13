/**
 * @module domains/music/utils/music-labels/util
 * @remarks Product-language labels of the song page (Spanish): theme badge and
 * kind, duration, season, the episodes text and compact counts.
 */
import {
  EPISODES_NUMERIC_TEXT,
  SEASON_LABELS,
  THEME_KIND_LABELS,
} from './constants'

/** `m:ss` of a duration in seconds; `undefined` when there is none. */
export const formatMusicDuration = (
  seconds: number | null | undefined
): string | undefined => {
  if (!seconds || seconds <= 0) return undefined
  const whole = Math.round(seconds)
  const rest = String(whole % 60).padStart(2, '0')
  return `${Math.floor(whole / 60)}:${rest}`
}

/** `ED 1`, `OP`; `undefined` for a theme of unknown type. */
export const getThemeBadge = (
  typeCode: string,
  sequence: number | null | undefined
): string | undefined => {
  if (typeCode !== 'OP' && typeCode !== 'ED') return undefined
  return sequence ? `${typeCode} ${sequence}` : typeCode
}

/** `Ending 1`, `Opening`, or `Tema` for an unknown type. */
export const getThemeKind = (
  typeCode: string,
  sequence: number | null | undefined
): string => {
  const kind = THEME_KIND_LABELS[typeCode] ?? THEME_KIND_LABELS.UNK
  return sequence && typeCode !== 'UNK' ? `${kind} ${sequence}` : kind
}

/** `Otoño 2023`; the year alone when the season is unknown. */
export const getSeasonLabel = (
  season: string | null | undefined,
  year: number | null | undefined
): string | undefined => {
  if (!year) return undefined
  const name = season ? SEASON_LABELS[season.toLowerCase()] : undefined
  return name ? `${name} ${year}` : String(year)
}

/**
 * The episodes where a theme plays, as MAL stores them (free text).
 *
 * @remarks A bare range (`2-28`) gets the word "Episodios"; text that already
 * says what it is stays as written. Empty text hides the row.
 */
export const formatEpisodesText = (
  text: string | null | undefined
): string | undefined => {
  const trimmed = text?.trim()
  if (!trimmed) return undefined
  return EPISODES_NUMERIC_TEXT.test(trimmed) ? `Episodios ${trimmed}` : trimmed
}

/** `950`, `1,2 mil`, `18 mil`, `2,3 M`. */
export const formatPlayCount = (count: number): string => {
  if (count < 1000) return String(count)
  const [scaled, unit] =
    count >= 1_000_000 ? [count / 1_000_000, 'M'] : [count / 1000, 'mil']
  // Floor, never round up: a count must not claim more than it has.
  const text = String(
    scaled >= 10 ? Math.floor(scaled) : Math.floor(scaled * 10) / 10
  )
  return `${text.replace('.', ',')} ${unit}`
}
