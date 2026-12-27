/**
 * Information rows of what is known about the artist.
 *
 * @module domains/music/components/artist-details/profile-rows
 */
import type { EntityInfoRow } from '@components/entity-page'
import type { ArtistDetail } from '@music/types'
import { listValue } from '@people/utils/entity-facts'
import { factLimit } from '@people/utils/fact-values'
import { buildPersonHref } from '@people/utils/people-href'
import { formatPersonName } from '@utils/person-name'

const KIND_LABELS: Record<string, string> = {
  person: 'Person',
  group: 'Group',
}

/** Label and fact kind of the artist's facts, in panel order. */
const FACT_ROWS = [
  ['Occupation', 'occupation'],
  ['Genres', 'genre'],
  ['Instruments', 'instrument'],
  ['Label', 'label'],
  ['Agency', 'agency'],
  ['Also known as', 'alias'],
] as const

/** Rows of what the artist row and its staff profile say. */
export const buildProfileRows = ({
  kind,
  country,
  birthday,
  formed,
  person,
  deathDate,
  activeYears,
  facts,
}: ArtistDetail): EntityInfoRow[] => {
  const rows: EntityInfoRow[] = [
    { label: 'Type', value: KIND_LABELS[kind ?? ''] ?? '' },
    { label: 'Born', value: birthday ?? '' },
    { label: 'Died', value: deathDate ?? '' },
    { label: 'Formed', value: formed ?? '' },
    { label: 'Country', value: country ?? '' },
    { label: 'Years active', value: activeYears ?? '' },
    ...FACT_ROWS.map(([label, kind]) => ({
      label,
      value: listValue(facts[kind], factLimit(kind)),
    })),
  ]
  if (person) {
    rows.push({
      label: 'Staff page',
      value: formatPersonName(person.name),
      href: buildPersonHref(person),
    })
  }
  return rows.filter(({ value }) => value !== '')
}
