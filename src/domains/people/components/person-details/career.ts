/**
 * Rows of the career facts of a person.
 *
 * @module domains/people/components/person-details/career
 */
import type { EntityInfoRow } from '@components/entity-page'
import type { PersonProfile } from '@people/types'
import { formatYears, listValue } from '@people/utils/entity-facts'
import { factLimit } from '@people/utils/fact-values'

/** Occupation, years active, agency and education; unknown ones are blank. */
export const getCareerRows = ({
  facts,
  activeFrom,
  activeTo,
}: PersonProfile): EntityInfoRow[] => [
  {
    label: 'Occupation',
    value: listValue(facts.occupation, factLimit('occupation')),
  },
  { label: 'Years active', value: formatYears(activeFrom, activeTo) },
  { label: 'Agency', value: listValue(facts.agency) },
  { label: 'Education', value: listValue(facts.education) },
]
