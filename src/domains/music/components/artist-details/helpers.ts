/**
 * Pure helpers of the artist page: hero copy, stat and information rows.
 *
 * @module domains/music/components/artist-details/helpers
 */
import type {
  EntityBar,
  EntityInfoRow,
  EntityStat,
} from '@components/entity-page'
import type { InfoGroup } from '@components/info-card/types'
import { pruneGroups, toWords } from '@components/info-card/helpers'
import type { ArtistDetail } from '@music/types'
import { buildLinksGroup } from '@people/components/entity-links'
import { formatNumber, joinParts } from './format'
import { buildProfileRows } from './profile-rows'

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
  hasVoiceRoles: boolean
): string =>
  joinParts([
    'Artist',
    artist.themes > 0 && 'Anime music',
    hasVoiceRoles && 'Voice actor',
  ])

/**
 * Line under the title: birth date and hometown, when known.
 *
 * @returns `Born Jan 21, 1980 · Niihama, Ehime, Japan`, or `undefined`
 */
export const buildArtistSubtitle = ({
  nameNative,
  birthday,
  info,
}: ArtistDetail): string | undefined => {
  const hometown = info.find(({ label }) => label === 'Hometown')?.value
  const born = birthday ? `Born ${birthday}` : undefined
  return joinParts([nameNative ?? undefined, born, hometown]) || undefined
}

/**
 * Corner stat: the number of themes with its split.
 *
 * @returns `95` with `44 OP · 51 ED · 68 anime` (zero parts left out), or
 * `undefined` for an artist without themes
 */
export const buildArtistStat = ({
  themes,
  openings,
  endings,
  anime,
}: ArtistDetail): EntityStat | undefined => {
  if (themes <= 0) return undefined
  return {
    label: 'Themes',
    value: formatNumber(themes),
    note: joinParts([
      openings > 0 && `${formatNumber(openings)} OP`,
      endings > 0 && `${formatNumber(endings)} ED`,
      anime > 0 && `${formatNumber(anime)} anime`,
    ]),
  }
}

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
  voicesHref: string
): EntityInfoRow[] => {
  const { info, themes, openings, endings, anime } = artist
  const rows: EntityInfoRow[] = [...buildProfileRows(artist), ...info]
  if (themes > 0) {
    const split = joinParts(
      [openings > 0 && `${openings} OP`, endings > 0 && `${endings} ED`],
      ', '
    )
    rows.push({
      label: 'Themes',
      value: split
        ? `${formatNumber(themes)} (${split})`
        : formatNumber(themes),
    })
  }
  if (anime > 0) rows.push({ label: 'Anime', value: formatNumber(anime) })
  if (voiceRoles > 0) {
    rows.push({
      label: 'Voice roles',
      value: `${formatNumber(voiceRoles)} characters`,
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
  voicesHref: string
): InfoGroup[] =>
  pruneGroups([
    {
      title: 'Details',
      blocks: [
        {
          kind: 'facts',
          facts: buildArtistInfoRows(artist, voiceRoles, voicesHref).filter(
            ({ label }) => !ELSEWHERE.has(label)
          ),
        },
      ],
    },
    {
      title: 'Genres',
      blocks: [{ kind: 'words', words: toWords(artist.facts.genre) }],
    },
    buildLinksGroup([...artist.websites, ...artist.links]),
  ])

/** Chart columns of the themes-by-year section. */
export const buildYearChartBars = ({ years }: ArtistDetail): EntityBar[] =>
  years.map(({ year, themes }) => ({ label: String(year), value: themes }))
