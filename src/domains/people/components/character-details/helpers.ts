/**
 * Pure derivations of the character page: tabs, hero figure and facts.
 *
 * @module domains/people/components/character-details/helpers
 * @remarks
 * Every row is skipped when its value is unknown, so callers can pass all
 * the data they have.
 */
import type {
  EntityInfoRow,
  EntityStat,
  EntityTab,
} from '@components/entity-page'
import { CHARACTER_PAGE_TABS, PEOPLE_TAB_LABELS } from '@people/constants'
import type { CastRole, CharacterProfile } from '@people/types'
import type { AboutFact } from '@people/utils/about-facts'
import { buildCharacterHref } from '@people/utils/people-href'
import type { CharacterSections } from '@people/utils/load-character-sections'

type Tab = (typeof CHARACTER_PAGE_TABS)[number]

const count = (value: number, unit: string) =>
  value > 0 ? `${value.toLocaleString('en-US')} ${unit}` : ''

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1)

/** Mono line above the title: `Character · Main role`. */
export const getCharacterKicker = (role: CastRole | undefined): string =>
  role ? `Character · ${capitalize(role)} role` : 'Character'

/** Number of voice actors across every dub language of the character. */
export const countVoiceActors = ({ voiceActors }: CharacterProfile): number =>
  voiceActors.reduce((sum, { actors }) => sum + actors.length, 0)

/**
 * Which tabs have data: Overview always, the others when their list is not
 * empty.
 */
export const getCharacterTabAvailability = (
  profile: CharacterProfile,
  { total, media }: Pick<CharacterSections, 'total' | 'media'>
): Record<Tab, boolean> => ({
  overview: true,
  appearances: total > 0,
  voices: profile.voiceActors.length > 0,
  media: media.length > 0,
})

/** Tab bar of the page: only the tabs with data, each a real link. */
export const getCharacterTabs = (
  profile: CharacterProfile,
  sections: Pick<CharacterSections, 'total' | 'media'>
): EntityTab[] => {
  const available = getCharacterTabAvailability(profile, sections)
  const counts: Partial<Record<Tab, number>> = {
    appearances: sections.total,
    voices: countVoiceActors(profile),
    media: sections.media.length,
  }
  return CHARACTER_PAGE_TABS.filter((id) => available[id]).map((id) => ({
    id,
    label: PEOPLE_TAB_LABELS[id],
    href: buildCharacterHref(profile, id),
    count: counts[id],
  }))
}

/** Hero figure: favorites with the anime and manga the character is in. */
export const getCharacterStat = (
  { favorites }: CharacterProfile,
  counts: CharacterSections['counts']
): EntityStat | undefined => {
  if (!favorites) return undefined
  const note = [
    count(counts?.anime ?? 0, 'anime'),
    count(counts?.manga ?? 0, 'manga'),
  ]
    .filter(Boolean)
    .join(' · ')
  return {
    label: 'Favorites',
    value: favorites.toLocaleString('en-US'),
    note: note || undefined,
  }
}

/**
 * Rows of the aside Information panel.
 *
 * @param facts - Profile facts of {@link getCharacterProfile}
 * @param role - Most important cast role
 */
export const getCharacterInfoRows = (
  { favorites }: CharacterProfile,
  facts: AboutFact[],
  role: CastRole | undefined,
  counts: CharacterSections['counts']
): EntityInfoRow[] => [
  { label: 'Role', value: role ? capitalize(role) : '' },
  ...facts,
  {
    label: 'Favorites',
    value: favorites ? favorites.toLocaleString('en-US') : '',
  },
  { label: 'Anime', value: counts?.anime ? String(counts.anime) : '' },
  { label: 'Manga', value: counts?.manga ? String(counts.manga) : '' },
]
