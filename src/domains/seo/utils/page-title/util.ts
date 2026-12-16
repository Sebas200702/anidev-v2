/**
 * `<title>` builders: type context first, brand last.
 *
 * @module domains/seo/utils/page-title/util
 * @remarks Overview: `{name} (Anime) - AniDev` for anime and manga,
 * `{name} - {Type} - AniDev` for the rest. Tabs: `{name} {tab label} - AniDev`
 * with the same label the Open Graph card prints (`OG_TAB_LABELS`).
 */
import type { OgSection } from '@seo/constants/og-image'
import { getOgTabLabel } from '@seo/utils/og-image/tab-label'

const BRAND = 'AniDev'

/** Title of the home page. */
export const HOME_TITLE = `${BRAND} - Discover Anime, Manga & Anime Music`

const PAREN_TYPES: Partial<Record<OgSection, string>> = {
  anime: 'Anime',
  manga: 'Manga',
}

const DASH_TYPES: Partial<Record<OgSection, string>> = {
  character: 'Character',
  staff: 'Anime Staff',
  studio: 'Anime Studio',
  magazine: 'Manga Magazine',
  artist: 'Anime Music Artist',
}

/**
 * Title of an entity overview.
 *
 * @param section - Entity section
 * @param name - Display name
 */
export const buildEntityTitle = (section: OgSection, name: string): string => {
  const paren = PAREN_TYPES[section]
  if (paren) return `${name} (${paren}) - ${BRAND}`
  const dash = DASH_TYPES[section]
  return dash ? `${name} - ${dash} - ${BRAND}` : `${name} - ${BRAND}`
}

/**
 * Title of a tab; the overview and unknown tabs get the overview title.
 *
 * @example
 * ```typescript
 * buildTabTitle('anime', 'Cowboy Bebop', 'characters')
 * // 'Cowboy Bebop Characters & Voice Actors - AniDev'
 * ```
 */
export const buildTabTitle = (
  section: OgSection,
  name: string,
  tab?: string
): string => {
  const label = getOgTabLabel(section, tab)
  return label ? `${name} ${label} - ${BRAND}` : buildEntityTitle(section, name)
}

const SONG_KINDS = { OP: 'Opening', ED: 'Ending' } as const

/** Fields of a song page that feed its title. */
export interface SongTitleInput {
  title: string
  artist?: string
  animeTitle?: string
  typeCode: 'OP' | 'ED' | 'UNK'
}

/**
 * Title of a song page, e.g. `Believe by Folder5 - One Piece Opening - AniDev`.
 */
export const buildSongTitle = ({
  title,
  artist,
  animeTitle,
  typeCode,
}: SongTitleInput): string => {
  const head = artist ? `${title} by ${artist}` : title
  const kind =
    typeCode === 'UNK' ? 'Anime Song' : `Anime ${SONG_KINDS[typeCode]}`
  const context =
    typeCode !== 'UNK' && animeTitle
      ? `${animeTitle} ${SONG_KINDS[typeCode]}`
      : kind
  return `${head} - ${context} - ${BRAND}`
}
