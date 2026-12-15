/**
 * Helpers of the song page blocks mapper.
 *
 * @module domains/music/mappers/song-page-blocks/helpers
 */
import { buildCatalogHref } from '@utils/entity-route'
import type { AnimeThemeWithCredits } from '@music/types/music-db-types'
import type { ItemNav, ItemNavCard } from '@player/components/ItemContext/types'
import type { MetaItem } from '@player/components/MetaList/types'
import type { ArtistDetail } from '@music/types'
import { getMusicRoute } from '@player/utils/music-item'
import { THEME_TYPE_LABELS, THEME_TYPE_ORDER } from './constants'

const typeRank = ({ type }: AnimeThemeWithCredits) =>
  THEME_TYPE_ORDER[type as keyof typeof THEME_TYPE_ORDER] ?? 2

/** Openings before endings, keeping the stored order inside each group. */
export const orderThemes = (
  themes: readonly AnimeThemeWithCredits[]
): AnimeThemeWithCredits[] =>
  themes
    .map((theme, index) => ({ theme, index }))
    .sort((a, b) => typeRank(a.theme) - typeRank(b.theme) || a.index - b.index)
    .map(({ theme }) => theme)

const toCard = (
  theme: AnimeThemeWithCredits,
  coverFor: (musicId: number) => string,
  isNext: boolean
): ItemNavCard => {
  const code = theme.sequence ? `${theme.type} ${theme.sequence}` : theme.type
  const artists = theme.artists.map(({ name }) => name).join(', ')
  const title = theme.title?.trim() || 'Untitled'
  return {
    label: isNext ? `${code} · Next` : code,
    title: artists ? `${title} — ${artists}` : title,
    href: getMusicRoute(theme.id),
    imageUrl: coverFor(theme.id),
  }
}

/** Previous / next theme of the same anime around a song. */
export const buildThemeNav = (
  musicId: number,
  themes: readonly AnimeThemeWithCredits[],
  coverFor: (musicId: number) => string
): ItemNav => {
  const ordered = orderThemes(themes)
  const index = ordered.findIndex(({ id }) => id === musicId)
  if (index < 0) return {}
  const previous = ordered[index - 1]
  const next = ordered[index + 1]
  return {
    previous: previous ? toCard(previous, coverFor, false) : undefined,
    next: next ? toCard(next, coverFor, true) : undefined,
  }
}

/** Formation / birth date, song and anime counts of an artist. */
export const buildArtistMeta = ({
  birthday,
  themes,
  anime,
}: ArtistDetail): MetaItem[] =>
  [
    { icon: 'calendar', label: birthday ? `Since ${birthday}` : '' },
    { icon: 'music', label: themes > 0 ? `${themes} songs` : '' },
    { icon: 'tv', label: anime > 0 ? `${anime} anime` : '' },
  ].filter(({ label }) => label !== '') as MetaItem[]

/**
 * Label of a theme type, with the anime when given.
 *
 * @example
 * buildSongEyebrow('OP', 'Sousou no Frieren') // 'Opening · Sousou no Frieren'
 */
export const buildSongEyebrow = (
  typeCode: string,
  animeTitle?: string
): string => {
  const label =
    THEME_TYPE_LABELS[typeCode as keyof typeof THEME_TYPE_LABELS] ?? 'Song'
  return animeTitle ? `${label} · ${animeTitle}` : label
}
