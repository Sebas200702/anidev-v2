/**
 * Helpers of the song page blocks mapper.
 *
 * @module domains/music/mappers/song-page-blocks/helpers
 */
import { buildCatalogHref } from '@utils/entity-route'
import type { AnimeThemeWithCredits } from '@music/types/music-db-types'
import type {
  ItemNav,
  ItemNavCard,
} from '@player/components/item-context/types'
import type { MetaItem } from '@player/components/meta-list/types'
import type { ArtistDetail } from '@music/types'
import { THEME_TYPE_ORDER } from './constants'
import { localizeDateText } from '@people/utils/partial-date'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

const typeRank = ({ type }: AnimeThemeWithCredits) =>
  THEME_TYPE_ORDER[type as keyof typeof THEME_TYPE_ORDER] ?? 2

/** Openings before endings, keeping the stored order inside each group. */
export const orderThemes = (
  themes: readonly AnimeThemeWithCredits[]
): AnimeThemeWithCredits[] =>
  themes
    .map((theme, index) => ({ theme, index }))
    .toSorted(
      (a, b) => typeRank(a.theme) - typeRank(b.theme) || a.index - b.index
    )
    .map(({ theme }) => theme)

/** `OP 2`, or just the type for a theme without a number. */
export const themeCode = ({
  type,
  sequence,
}: Pick<AnimeThemeWithCredits, 'type' | 'sequence'>): string =>
  sequence ? `${type} ${sequence}` : type

const toCard = (
  theme: AnimeThemeWithCredits,
  coverFor: (musicId: number) => string,
  isNext: boolean,
  locale?: Locale
): ItemNavCard => {
  const t = translator(locale)
  const code = themeCode(theme)
  const artists = theme.artists.map(({ name }) => name).join(', ')
  const title = theme.title?.trim() || t('Untitled')
  return {
    label: isNext ? `${code} · ${t('Next')}` : code,
    title: artists ? `${title} — ${artists}` : title,
    href: buildCatalogHref('music', theme.id, theme.title),
    imageUrl: coverFor(theme.id),
  }
}

/** Previous / next theme of the same anime around a song. */
export const buildThemeNav = (
  musicId: number,
  themes: readonly AnimeThemeWithCredits[],
  coverFor: (musicId: number) => string,
  locale?: Locale
): ItemNav => {
  const ordered = orderThemes(themes)
  const index = ordered.findIndex(({ id }) => id === musicId)
  if (index < 0) return {}
  const previous = ordered[index - 1]
  const next = ordered[index + 1]
  return {
    previous: previous ? toCard(previous, coverFor, false, locale) : undefined,
    next: next ? toCard(next, coverFor, true, locale) : undefined,
  }
}

/** Formation / birth date, song and anime counts of an artist. */
export const buildArtistMeta = (
  { birthday, themes, anime }: ArtistDetail,
  locale?: Locale
): MetaItem[] => {
  const t = translator(locale)
  const since = birthday
    ? t('Since {year}', { year: localizeDateText(locale, birthday) })
    : ''
  return [
    { icon: 'calendar', label: since },
    {
      icon: 'music',
      label: themes > 0 ? t('{count} songs', { count: themes }) : '',
    },
    { icon: 'tv', label: anime > 0 ? `${anime} anime` : '' },
  ].filter(({ label }) => label !== '') as MetaItem[]
}
