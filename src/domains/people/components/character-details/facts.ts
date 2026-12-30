/**
 * Profile facts of the character page.
 *
 * @module domains/people/components/character-details/facts
 */
import type { CharacterProfile } from '@people/types'
import { type AboutFact, parseAbout } from '@people/utils/about-facts'
import { formatAge, isKnownValue } from '@people/utils/profile-facts'
import type { Locale } from '@shared/i18n/locales'
import { pickBirthday } from './birthday'
import { getCharacterFactRows } from './fact-rows'

const clean = ({ label, value }: AboutFact): AboutFact => {
  if (label === 'Age') return { label, value: formatAge(value) }
  return { label, value: isKnownValue(value) ? value.trim() : '' }
}

/**
 * The structured columns first, then the `Key: value` lines of the `about`
 * text (`Eyes`, `Hair`…) the columns do not already cover.
 *
 * @returns The known facts and the remaining prose of the `about` text
 */
export const getCharacterProfile = (
  profile: CharacterProfile,
  locale?: Locale
): { facts: AboutFact[]; prose: string } => {
  const parsed = parseAbout(profile.about)
  const columns = [
    { label: 'Gender', value: profile.gender ?? '' },
    { label: 'Age', value: profile.age ?? '' },
    { label: 'Birthday', value: pickBirthday(profile, parsed.facts) },
    { label: 'Blood type', value: profile.bloodType ?? '' },
    { label: 'Height', value: profile.height ? `${profile.height} cm` : '' },
    { label: 'Weight', value: profile.weight ? `${profile.weight} kg` : '' },
  ]
    .map(clean)
    .filter(({ value }) => value !== '')
  const { facts, prose } = parsed
  const added = getCharacterFactRows(profile, locale)
  const known = new Set(
    [...columns, ...added].flatMap(({ label }) => label.toLowerCase())
  )
  for (const { over } of added) for (const label of over) known.add(label)
  const rest = facts
    .filter(({ label }) => !known.has(label.toLowerCase()))
    .map(clean)
    .filter(({ value }) => value !== '')
  const rows = added.map(({ label, value }) => ({ label, value }))
  return { facts: [...columns, ...rows, ...rest], prose }
}
