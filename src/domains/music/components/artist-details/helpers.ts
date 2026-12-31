/**
 * Pure helpers of the artist page: hero copy, stat and information rows.
 *
 * @module domains/music/components/artist-details/helpers
 */
import type { EntityBar, EntityInfoRow } from '@components/entity-page'
import type { InfoGroup } from '@components/info-card/types'
import { pruneGroups, toWords } from '@components/info-card/helpers'
import type { ArtistDetail } from '@music/types'
import { buildLinksGroup } from '@people/components/entity-links'
import { localizeFactWords } from '@people/utils/fact-values'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { joinParts } from './format'
import { buildProfileRows } from './profile-rows'
import { groupNumber } from '@shared/i18n/format/number'

export * from './hero'

/**
 * Rows of the information panel: the biography facts, then the catalog
 * counts. Counts of zero are left out.
 *
 * @param artist - The artist
 * @param voiceRoles - Voice roles (`0` when unknown or none)
 * @param voicesHref - Voice roles tab, linked from the count
 */
export const buildArtistInfoRows = (
  artist: ArtistDetail,
  voiceRoles: number,
  voicesHref: string,
  locale?: Locale
): EntityInfoRow[] => {
  const { info, themes, openings, endings, anime } = artist
  const rows: EntityInfoRow[] = [...buildProfileRows(artist, locale), ...info]
  if (themes > 0) {
    const split = joinParts(
      [openings > 0 && `${openings} OP`, endings > 0 && `${endings} ED`],
      ', '
    )
    rows.push({
      label: 'Themes',
      value: split
        ? `${groupNumber(locale, themes)} (${split})`
        : groupNumber(locale, themes),
    })
  }
  if (anime > 0)
    rows.push({ label: 'Anime', value: groupNumber(locale, anime) })
  if (voiceRoles > 0) {
    rows.push({
      label: 'Voice roles',
      value: translator(locale)('{count} characters', {
        count: groupNumber(locale, voiceRoles),
      }),
      href: voicesHref,
    })
  }
  return rows
}

/** Rows the hero stat and the genre list say instead. */
const ELSEWHERE = new Set(['Genres', 'Themes', 'Anime'])

/** The information card: details, genres and links. */
export const buildArtistInfoGroups = (
  artist: ArtistDetail,
  voiceRoles: number,
  voicesHref: string,
  locale?: Locale
): InfoGroup[] =>
  pruneGroups([
    {
      title: 'Details',
      blocks: [
        {
          kind: 'facts',
          facts: buildArtistInfoRows(
            artist,
            voiceRoles,
            voicesHref,
            locale
          ).filter(({ label }) => !ELSEWHERE.has(label)),
        },
      ],
    },
    {
      title: 'Genres',
      blocks: [
        {
          kind: 'words',
          words: toWords(localizeFactWords(locale, artist.facts.genre)),
        },
      ],
    },
    buildLinksGroup([...artist.websites, ...artist.links], locale),
  ])

/** Chart columns of the themes-by-year section. */
export const buildYearChartBars = ({ years }: ArtistDetail): EntityBar[] =>
  years.map(({ year, themes }) => ({ label: String(year), value: themes }))
