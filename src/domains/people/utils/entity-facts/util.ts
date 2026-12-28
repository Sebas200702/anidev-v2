/**
 * Pure derivations of the fact tables of an entity.
 *
 * @module domains/people/utils/entity-facts/util
 */
import { normaliseFactValues } from '@people/utils/fact-values'
import { isKnownValue } from '@people/utils/profile-facts'
import type { EntityFacts, FactRow } from './types'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

/** Values of a kind an information row prints before `+N more`. */
export const FACT_LIST_LIMIT = 8

/** Groups rows by kind in their display form; blanks and repeats are left out. */
export const groupFacts = (rows: FactRow[]): EntityFacts => {
  const facts: EntityFacts = {}
  const seen = new Set<string>()
  for (const { kind, value } of rows) {
    const text = value.trim()
    const key = `${kind}:${text.toLowerCase()}`
    if (!isKnownValue(text) || seen.has(key)) continue
    seen.add(key)
    const values = facts[kind] ?? []
    values.push(text)
    facts[kind] = values
  }
  return Object.fromEntries(
    Object.entries(facts)
      .map(([kind, values]) => [kind, normaliseFactValues(kind, values)])
      .filter(([, values]) => values.length > 0)
  )
}

/** `a, b +3 more`; empty without values. */
export const listValue = (
  values: string[] | undefined,
  limit = FACT_LIST_LIMIT,
  locale?: Locale
): string => {
  if (!values) return ''
  const shown = values.slice(0, limit).join(', ')
  const rest = values.length - limit
  return rest > 0
    ? `${shown} ${translator(locale)('+{count} more', { count: rest })}`
    : shown
}

/** `2001 – 2010`, `Since 2001`, `Until 2010` or nothing. */
export const formatYears = (
  from: number | null | undefined,
  to: number | null | undefined,
  locale?: Locale
): string => {
  const t = translator(locale)
  if (from && to) return `${from} – ${to}`
  if (from) return t('Since {year}', { year: from })
  return to ? t('Until {year}', { year: to }) : ''
}
