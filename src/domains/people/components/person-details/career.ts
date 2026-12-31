/**
 * Rows of the career facts of a person.
 *
 * @module domains/people/components/person-details/career
 */
import type { EntityInfoRow } from '@components/entity-page'
import type { PersonProfile } from '@people/types'
import { formatYears, listValue } from '@people/utils/entity-facts'
import { factLimit, localizeFactWords } from '@people/utils/fact-values'
import type { Locale } from '@shared/i18n/locales'

/** Occupation, years active, agency and education; unknown ones are blank. */
export const getCareerRows = (
  { facts, activeFrom, activeTo }: PersonProfile,
  locale?: Locale
): EntityInfoRow[] => [
  {
    label: 'Occupation',
    value: listValue(
      localizeFactWords(locale, facts.occupation),
      factLimit('occupation'),
      locale
    ),
  },
  { label: 'Years active', value: formatYears(activeFrom, activeTo, locale) },
  { label: 'Agency', value: listValue(facts.agency, undefined, locale) },
  { label: 'Education', value: listValue(facts.education, undefined, locale) },
]
