/**
 * Pure derivations of the person page body: facts, aside rows and chart.
 *
 * @module domains/people/components/person-details/facts
 * @remarks Every value that is unknown (`0`, blank) is left out.
 */
import type { EntityBar, EntityInfoRow } from '@components/entity-page'
import type { PersonProfile, PersonStats } from '@people/types'
import { type AboutFact, parseAbout } from '@people/utils/about-facts'
import { listValue } from '@people/utils/entity-facts'
import { formatPartialDate } from '@people/utils/partial-date'
import { isKnownValue } from '@people/utils/profile-facts'
import { getCareerRows } from './career'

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
  value > 0
    ? `${value.toLocaleString('en-US')} ${value === 1 ? noun.replace(/s$/, '') : noun}`
    : ''

/** Rows the stored columns give, with the biography labels they replace. */
const columnRows = ({ birthplace, bloodType, height }: PersonProfile) =>
  [
    { label: 'Birthplace', value: birthplace ?? '', over: 'birth place' },
    { label: 'Blood type', value: bloodType ?? '', over: 'blood type' },
    { label: 'Height', value: height ? `${height} cm` : '', over: 'height' },
  ].filter(({ value }) => isKnownValue(value))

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
  const columns = columnRows(profile)
  const career = getCareerRows(profile).filter(({ value }) => value !== '')
  const replaced = new Set([
    ...columns.flatMap(({ label, over }) => [label.toLowerCase(), over]),
    ...career.map(({ label }) => label.toLowerCase()),
  ])
  const aliases = [
    ...(stats?.alternativeNames ?? []),
    ...(profile.facts.alias ?? []),
  ]
  const ordered = [
    ...columns.map(({ label, value }) => ({ label, value })),
    ...facts.filter(({ label }) => !replaced.has(label.toLowerCase())),
  ].sort((a, b) => rank(a.label) - rank(b.label))
  const { counts } = profile
  const stated = new Set(ordered.map(({ label }) => label.toLowerCase()))
  return [
    { label: 'Born', value: formatPartialDate(profile.birthday) },
    { label: 'Died', value: formatPartialDate(profile.deathDate) },
    ...ordered,
    ...career,
    {
      label: 'Hobbies',
      value: stated.has('hobbies') ? '' : listValue(profile.facts.hobby),
    },
    { label: 'Also known as', value: listValue([...new Set(aliases)]) },
    { label: 'Roles', value: unit(counts.voices, 'characters') },
    { label: 'Credits', value: unit(counts.animeCredits, 'anime') },
    { label: 'Manga credits', value: unit(counts.mangaCredits, 'manga') },
    {
      label: 'Songs',
      value: counts.music > 0 ? counts.music.toLocaleString('en-US') : '',
    },
  ]
}

/** Columns of the anime-by-decade chart (`1990s`). */
export const getDecadeBars = (stats: PersonStats | null): EntityBar[] =>
  (stats?.animeByDecade ?? []).map(({ decade, count }) => ({
    label: `${decade}s`,
    value: count,
  }))
