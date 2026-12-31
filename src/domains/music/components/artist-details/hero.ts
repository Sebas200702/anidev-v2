/**
 * Hero copy of the artist page: portrait, kicker, subtitle and stat.
 *
 * @module domains/music/components/artist-details/hero
 */
import type { EntityStat } from '@components/entity-page'
import type { ArtistDetail } from '@music/types'
import { localizeDateText } from '@people/utils/partial-date'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { joinParts } from './format'
import { groupNumber } from '@shared/i18n/format/number'

/** Portrait of the hero: the staff poster; without one the initials stand. */
export const getArtistPortrait = ({
  imageUrl,
}: ArtistDetail): string | undefined => imageUrl ?? undefined

/**
 * Kicker above the title.
 *
 * @param artist - The artist
 * @param hasVoiceRoles - Whether the artist has voice roles
 * @returns `Artist · Anime music`, plus `· Voice actor` with roles
 */
export const buildArtistKicker = (
  artist: ArtistDetail,
  hasVoiceRoles: boolean,
  locale?: Locale
): string => {
  const t = translator(locale)
  return joinParts([
    t('Artist'),
    artist.themes > 0 && t('Anime music'),
    hasVoiceRoles && t('Voice actor'),
  ])
}

/**
 * Line under the title: birth date and hometown, when known.
 *
 * @returns `Born Jan 21, 1980 · Niihama, Ehime, Japan`, or `undefined`
 */
export const buildArtistSubtitle = (
  { nameNative, birthday, info }: ArtistDetail,
  locale?: Locale
): string | undefined => {
  const hometown = info.find(({ label }) => label === 'Hometown')?.value
  const born = birthday
    ? translator(locale)('Born {date}', {
        date: localizeDateText(locale, birthday),
      })
    : undefined
  return joinParts([nameNative ?? undefined, born, hometown]) || undefined
}

/**
 * Corner stat: the number of themes with its split.
 *
 * @returns `95` with `44 OP · 51 ED · 68 anime` (zero parts left out), or
 * `undefined` for an artist without themes
 */
export const buildArtistStat = (
  { themes, openings, endings, anime }: ArtistDetail,
  locale?: Locale
): EntityStat | undefined => {
  if (themes <= 0) return undefined
  return {
    label: translator(locale)('Themes'),
    value: groupNumber(locale, themes),
    note: joinParts([
      openings > 0 && `${groupNumber(locale, openings)} OP`,
      endings > 0 && `${groupNumber(locale, endings)} ED`,
      anime > 0 && `${groupNumber(locale, anime)} anime`,
    ]),
  }
}
