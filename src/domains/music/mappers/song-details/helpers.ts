/**
 * Helpers of the song details mapper.
 *
 * @module domains/music/mappers/song-details/helpers
 */
import { THEME_TYPE_LABELS } from '@music/mappers/song-page-blocks/constants'
import type { AnimeThemeWithCredits } from '@music/types/music-db-types'
import { buildEntityHref, buildEntitySlug } from '@utils/entity-route'

/** Slugs taken by the song's own routes (`/music/:id/play`). */
const RESERVED_SONG_SLUGS = new Set(['play'])

/** Details page of a song: `/music/:id/:slug`. */
export const buildSongHref = (id: number, title: string): string => {
  const slug = buildEntitySlug(title)
  return buildEntityHref({
    section: 'music',
    malId: id,
    slug: RESERVED_SONG_SLUGS.has(slug) ? `${slug}-song` : slug,
  })
}

/** `OP 1`, or just `ED` without a sequence. */
export const getThemeCode = ({ type, sequence }: AnimeThemeWithCredits) =>
  sequence ? `${type} ${sequence}` : type

/** `Ending 1`, `Opening`; `undefined` for an unknown type. */
export const getThemeName = (
  typeCode: string,
  sequence?: number | null
): string | undefined => {
  const name = THEME_TYPE_LABELS[typeCode as keyof typeof THEME_TYPE_LABELS]
  if (!name) return undefined
  return sequence ? `${name} ${sequence}` : name
}

/** Display names of the stores; unknown providers keep their id. */
const STORE_LABELS: Record<string, string> = {
  spotify: 'Spotify',
  apple: 'Apple Music',
  amazon: 'Amazon Music',
  youtube: 'YouTube Music',
}

/** `Apple Music` for `apple`. */
export const getStoreLabel = (provider: string): string =>
  STORE_LABELS[provider] ?? provider

const resolutionValue = (label: string) => Number.parseInt(label, 10) || 0

/** `480` → `480p`; labels with a unit stay as they are. */
const toQualityLabel = (label: string) =>
  /^\d+$/.test(label.trim()) ? `${label.trim()}p` : label.trim()

/** Distinct qualities, best first (`1080p`, `720p`). */
export const sortResolutions = (labels: readonly string[]): string[] =>
  [...new Set(labels.map(toQualityLabel))].sort(
    (a, b) => resolutionValue(b) - resolutionValue(a)
  )
