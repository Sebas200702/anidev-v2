/**
 * Pure derivations of the person page body: facts, aside rows and chart.
 *
 * @module domains/people/components/person-details/facts
 * @remarks Every value that is unknown (`0`, blank) is left out.
 */
import type { EntityBar, EntityInfoRow } from '@components/entity-page'
import type { PersonProfile, PersonStats } from '@people/types'
import { type AboutFact, parseAbout } from '@people/utils/about-facts'

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const FACT_ORDER = [
  'Birthplace',
  'Birth place',
  'Blood type',
  'Height',
  'Weight',
  'Hobbies',
  'Skills',
]

/** `23 anime`; empty for `0`, so unknown counts never render. */
export const unit = (value: number, noun: string) =>
  value > 0 ? `${value.toLocaleString('en-US')} ${noun}` : ''

/**
 * Formats a stored birthday.
 *
 * @param birthday - `1965-05-24`, a bare year or unknown
 * @returns `May 24, 1965`, the year, or `''` for anything else
 */
export const formatBirthday = (birthday: string | null): string => {
  const text = birthday?.trim() ?? ''
  if (/^\d{4}$/.test(text)) return text
  if (!ISO_DATE.test(text)) return ''
  return new Date(`${text}T00:00:00Z`).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

/** The `about` text split into facts (`Birthplace: …`) and biography. */
export const getPersonAbout = ({ about }: PersonProfile) => parseAbout(about)

/**
 * Rows of the aside Information panel: birth date, the facts of the `about`
 * text (known ones first), aliases and the credit counts.
 */
export const getPersonInfoRows = (
  profile: PersonProfile,
  facts: AboutFact[],
  stats: PersonStats | null
): EntityInfoRow[] => {
  const rank = (label: string) => {
    const index = FACT_ORDER.indexOf(label)
    return index === -1 ? FACT_ORDER.length : index
  }
  const ordered = [...facts].sort((a, b) => rank(a.label) - rank(b.label))
  const { counts } = profile
  return [
    { label: 'Born', value: formatBirthday(profile.birthday) },
    ...ordered,
    { label: 'Also known as', value: stats?.alternativeNames.join(', ') ?? '' },
    { label: 'Roles', value: unit(counts.voices, 'characters') },
    { label: 'Credits', value: unit(counts.animeCredits, 'anime') },
    { label: 'Manga credits', value: unit(counts.mangaCredits, 'manga') },
    { label: 'Music', value: unit(counts.music, 'songs') },
  ]
}

/** Columns of the anime-by-decade chart (`1990s`). */
export const getDecadeBars = (stats: PersonStats | null): EntityBar[] =>
  (stats?.animeByDecade ?? []).map(({ decade, count }) => ({
    label: `${decade}s`,
    value: count,
  }))
