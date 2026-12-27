/**
 * Pure derivations of the person (staff / voice actor) page header: kind,
 * hero figure, subtitle and tabs.
 *
 * @module domains/people/components/person-details/helpers
 * @remarks
 * One page serves staff and voice actors: a person whose voice roles are at
 * least as many as their anime credits reads as a voice actor (the rule of the
 * search cards). Every value that is unknown (`0`, blank) is left out.
 */
import type { EntityStat, EntityTab } from '@components/entity-page'
import { PEOPLE_TAB_LABELS, PERSON_PAGE_TABS } from '@people/constants'
import type { PersonProfile, PersonStats } from '@people/types'
import type { PersonSections } from '@people/utils/load-person-sections'
import { formatPartialDate } from '@people/utils/partial-date'
import { buildPersonHref } from '@people/utils/people-href'
import { unit } from './facts'

type Tab = (typeof PERSON_PAGE_TABS)[number]
type Counts = PersonProfile['counts']

const JAPANESE_SCRIPT = /[぀-ヿ㐀-鿿]/

/** Full credits of a person: anime plus manga. */
export const getCreditCount = ({ animeCredits, mangaCredits }: Counts) =>
  animeCredits + mangaCredits

/** Whether the person reads as a voice actor (voice roles dominate). */
export const isVoiceActor = ({ voices, animeCredits }: Counts): boolean =>
  voices > 0 && voices >= animeCredits

/** Mono line above the title: `Voice actor · Japanese`, `Staff · Director`. */
export const getPersonKicker = (
  { counts }: PersonProfile,
  stats: PersonStats | null
): string => {
  if (isVoiceActor(counts)) {
    const language = stats?.languages[0]?.language
    return language ? `Voice actor · ${language}` : 'Voice actor'
  }
  const position = stats?.positions[0]?.name
  return position ? `Staff · ${position}` : 'Staff'
}

/** Hero figure: voice roles for a voice actor, credits for staff. */
export const getPersonStat = (
  { counts }: PersonProfile,
  stats: PersonStats | null
): EntityStat | undefined => {
  if (isVoiceActor(counts)) {
    return {
      label: 'Roles',
      value: counts.voices.toLocaleString('en-US'),
      note: unit(stats?.voicedAnime ?? 0, 'anime') || undefined,
    }
  }
  const total = getCreditCount(counts)
  if (total === 0) return undefined
  const note = [
    unit(counts.animeCredits, 'anime'),
    unit(counts.mangaCredits, 'manga'),
  ]
  return {
    label: 'Credits',
    value: total.toLocaleString('en-US'),
    note: note.filter(Boolean).join(' · ') || undefined,
  }
}

/**
 * Line under the title: the native name, else the alternative names when they
 * are in Japanese script, else the birth date.
 */
export const getPersonSubtitle = (
  { birthday, nameNative }: PersonProfile,
  stats: PersonStats | null
): { text: string; lang?: string } | undefined => {
  if (nameNative) {
    return {
      text: nameNative,
      lang: JAPANESE_SCRIPT.test(nameNative) ? 'ja' : undefined,
    }
  }
  const japanese = (stats?.alternativeNames ?? []).filter((name) =>
    JAPANESE_SCRIPT.test(name)
  )
  if (japanese.length > 0) {
    return { text: japanese.join(' · ').replaceAll(', ', ' · '), lang: 'ja' }
  }
  const born = formatPartialDate(birthday)
  return born ? { text: `Born ${born}` } : undefined
}

/** Which tabs have data: Overview always; the others by their lists. */
export const getPersonTabAvailability = (
  { counts }: PersonProfile,
  { media }: Pick<PersonSections, 'media'>
): Record<Tab, boolean> => ({
  overview: true,
  credits: getCreditCount(counts) > 0,
  roles: counts.voices > 0,
  media: media.length > 0,
})

/** Tab bar of the page: only the tabs with data, each a real link. */
export const getPersonTabs = (
  profile: PersonProfile,
  sections: Pick<PersonSections, 'media'>
): EntityTab[] => {
  const available = getPersonTabAvailability(profile, sections)
  const counts: Partial<Record<Tab, number>> = {
    credits: getCreditCount(profile.counts),
    roles: profile.counts.voices,
    media: sections.media.length,
  }
  return PERSON_PAGE_TABS.filter((id) => available[id]).map((id) => ({
    id,
    label: PEOPLE_TAB_LABELS[id],
    href: buildPersonHref(profile, id),
    count: counts[id],
  }))
}
