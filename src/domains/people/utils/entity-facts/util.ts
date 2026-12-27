/**
 * Pure derivations of the fact tables of an entity.
 *
 * @module domains/people/utils/entity-facts/util
 */
import { isKnownValue } from '@people/utils/profile-facts'
import type { EntityFacts, FactRow } from './types'

/** Values of a kind an information row prints before `+N more`. */
export const FACT_LIST_LIMIT = 8

/** Groups rows by kind, keeping their order; blanks and repeats are left out. */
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
  return facts
}

/** `a, b +3 more`; empty without values. */
export const listValue = (
  values: string[] | undefined,
  limit = FACT_LIST_LIMIT
): string => {
  if (!values) return ''
  const shown = values.slice(0, limit).join(', ')
  const rest = values.length - limit
  return rest > 0 ? `${shown} +${rest} more` : shown
}

/** `2001 – 2010`, `Since 2001`, `Until 2010` or nothing. */
export const formatYears = (
  from: number | null | undefined,
  to: number | null | undefined
): string => {
  if (from && to) return `${from} – ${to}`
  if (from) return `Since ${from}`
  return to ? `Until ${to}` : ''
}
