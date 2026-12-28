/**
 * Information rows of what is known about the artist.
 *
 * @module domains/music/components/artist-details/profile-rows
 */
import type { EntityInfoRow } from '@components/entity-page'
import type { ArtistDetail } from '@music/types'
import { listValue } from '@people/utils/entity-facts'
import { factLimit, localizeFactWords } from '@people/utils/fact-values'
import { buildPersonHref } from '@people/utils/people-href'
import { formatPersonName } from '@utils/person-name'
import { localizeDateText } from '@people/utils/partial-date'
import { localizeCountry } from '@shared/i18n/format'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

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

/** Kinds of common words; the others hold names. */
const WORD_KINDS = new Set(['occupation', 'genre', 'instrument'])

/** Rows of what the artist row and its staff profile say. */
export const buildProfileRows = (
  {
    kind,
    country,
    birthday,
    formed,
    person,
    deathDate,
    activeYears,
    facts,
  }: ArtistDetail,
  locale?: Locale
): EntityInfoRow[] => {
  const t = translator(locale)
  const date = (value: string | null) => localizeDateText(locale, value ?? '')
  const rows: EntityInfoRow[] = [
    { label: 'Type', value: t(KIND_LABELS[kind ?? ''] ?? '') },
    { label: 'Born', value: date(birthday) },
    { label: 'Died', value: date(deathDate) },
    { label: 'Formed', value: date(formed) },
    { label: 'Country', value: localizeCountry(locale, country ?? '') },
    { label: 'Years active', value: date(activeYears) },
    ...FACT_ROWS.map(([label, kind]) => ({
      label,
      value: listValue(
        WORD_KINDS.has(kind)
          ? localizeFactWords(locale, facts[kind])
          : facts[kind],
        factLimit(kind),
        locale
      ),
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
