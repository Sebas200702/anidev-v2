/**
 * Pure derivations of the character page: tabs, hero figure and facts.
 *
 * @module domains/people/components/character-details/helpers
 * @remarks
 * Every row is skipped when its value is unknown, so callers can pass all
 * the data they have.
 */
import { isTranslated, type Locale } from '@shared/i18n/locales'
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
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import { translator } from '@shared/i18n/translate'
import { drawnFact } from './drawn-fact'
import { groupNumber } from '@shared/i18n/format/number'

type Tab = (typeof CHARACTER_PAGE_TABS)[number]

const count = (value: number, unit: string, locale?: Locale) =>
  value > 0 ? `${groupNumber(locale, value)} ${unit}` : ''

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1)

/** Mono line above the title: `Character · Main role`. */
export const getCharacterKicker = (
  role: CastRole | undefined,
  locale?: Locale
): string => {
  const t = translator(locale)
  if (!role) return t('Character')
  const name = catalogLabel(catalogDictionary(locale), role)
  return t('Character · {role} role', {
    role: isTranslated(locale) ? name.toLowerCase() : capitalize(role),
  })
}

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
  sections: Pick<CharacterSections, 'total' | 'media'>,
  locale?: Locale
): EntityTab[] => {
  const available = getCharacterTabAvailability(profile, sections)
  const counts: Partial<Record<Tab, number>> = {
    appearances: sections.total,
    voices: countVoiceActors(profile),
    media: sections.media.length,
  }
  return CHARACTER_PAGE_TABS.filter((id) => available[id]).map((id) => ({
    id,
    label: translator(locale)(PEOPLE_TAB_LABELS[id]),
    href: buildCharacterHref(profile, id),
    count: counts[id],
  }))
}

/** Hero figure: favorites with the anime and manga the character is in. */
export const getCharacterStat = (
  { favorites }: CharacterProfile,
  counts: CharacterSections['counts'],
  locale?: Locale
): EntityStat | undefined => {
  if (!favorites) return undefined
  const note = [
    count(counts?.anime ?? 0, 'anime', locale),
    count(counts?.manga ?? 0, 'manga', locale),
  ]
    .filter(Boolean)
    .join(' · ')
  return {
    label: translator(locale)('Favorites'),
    value: groupNumber(locale, favorites),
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
  counts: CharacterSections['counts'],
  locale?: Locale
): EntityInfoRow[] => [
  {
    label: 'Role',
    value: role
      ? capitalize(catalogLabel(catalogDictionary(locale), role))
      : '',
  },
  ...facts.map((fact) => ({ ...fact, value: drawnFact(fact, locale) })),
  {
    label: 'Favorites',
    value: favorites ? groupNumber(locale, favorites) : '',
  },
  { label: 'Anime', value: counts?.anime ? String(counts.anime) : '' },
  { label: 'Manga', value: counts?.manga ? String(counts.manga) : '' },
]
