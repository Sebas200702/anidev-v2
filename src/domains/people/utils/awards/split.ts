/**
 * Splits an award name into awarding body and category. A wrong split is worse
 * than none: a name no rule reads clearly stays whole.
 *
 * @module domains/people/utils/awards/split
 */
import type { AwardParts } from './types'

const AWARD = /\b(awards?|prizes?)\b/i
const GENERIC = /^(grand )?(award|prize)s?$/i
const NAMED_CATEGORY = /^(best|worst|lifetime achievement)\b/i

const capital = (text: string): string => text[0].toUpperCase() + text.slice(1)

/** `Excellence Award` is the category `Excellence`. */
const bare = (category: string): string =>
  capital(category.replace(/(?<=\S) award$/i, ''))

const forParts = (value: string): AwardParts | null => {
  const [, body, rest] = value.match(/^(.+?) for (.+)$/) ?? []
  if (!body || GENERIC.test(body)) return null
  const category = rest.replace(/^(the|a) /i, '')
  return AWARD.test(body) || NAMED_CATEGORY.test(category)
    ? { body, category: capital(category) }
    : null
}

/** Shapes without `for`, each capturing the body and then the category. */
const SHAPES = [
  /^(.+? Awards?)(?::| [-–—−]) (.+)$/,
  /^(.+ (?:Awards?|Grand Prix|Film Festival|Drama Academy)) (Best .+)$/i,
  /^(.+ Awards?) (.+ Award)$/,
]

const edition = (value: string): AwardParts | null => {
  const [, number, body] =
    value.match(/^(\d{4}|\d+(?:st|nd|rd|th)) (.+ (?:Awards?|Prize))$/) ?? []
  if (!body) return null
  return { body, category: /\D/.test(number) ? `${number} edition` : number }
}

export const splitAward = (value: string): AwardParts => {
  const parts = forParts(value)
  if (parts) return parts
  for (const shape of SHAPES) {
    const [, body, category] = value.match(shape) ?? []
    if (body) return { body, category: bare(category) }
  }
  return edition(value) ?? { body: value }
}
