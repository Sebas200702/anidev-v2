/**
 * Where each stored doubt is shown, and which one names the article in the
 * list. Every doubt lands in exactly one place. Pure.
 *
 * @module domains/news/utils/review-doubts/util
 */
import type { NewsStoryType } from '@news/types'
import type { Doubt, DoubtCode } from '@news/utils/news-doubts'
import type { FactRow } from '@news/utils/review-view'
import { writtenDate } from '@news/utils/story-input/dates'

/** A text of the article that can be marked. */
export interface Field {
  key: string
  text: string
}

export const placeDoubts = (doubts: Doubt[], fields: Field[]) => {
  const byField = new Map<string, Doubt[]>()
  const whole: Doubt[] = []
  for (const doubt of doubts) {
    const quote = doubt.quote?.toLowerCase()
    const field = quote
      ? fields.find(({ text }) => text.toLowerCase().includes(quote))
      : undefined
    if (!field) whole.push(doubt)
    else byField.set(field.key, [...(byField.get(field.key) ?? []), doubt])
  }
  return { byField, whole }
}

/** Most important first. */
const ORDER: DoubtCode[] = [
  'reading',
  'headline',
  'flag',
  'contact',
  'adult',
  'type',
  'sources-changed',
  'no-entry',
  'template',
  'no-artwork',
  'language',
  'empty',
  'error',
  'no-reading',
]

const SHORT: Partial<Record<DoubtCode, string>> = {
  flag: 'Check the text',
  contact: 'Remove a contact',
  adult: 'Adult entry',
  'sources-changed': 'Sources changed',
  'no-entry': 'Pick a catalog entry',
  template: 'Plain template',
  'no-artwork': 'No artwork',
  language: 'Not in English',
  empty: 'Text missing',
  error: 'Check failed',
  'no-reading': 'Not read twice',
}

const BY_KIND: Record<string, string> = {
  date: 'Check the date',
  name: 'Check a name',
  number: 'Check a number',
  claim: 'Check a claim',
  quote: 'Check a quote',
  'source-conflict': 'Sources disagree',
}

/** The kinds only a person publishes. */
const BY_TYPE: Partial<Record<NewsStoryType, string>> = {
  obituary: 'Obituary: confirm it',
  interview: 'Interview: confirm it',
  industry: 'Industry news: confirm it',
  other: 'Other news: confirm it',
}

/** `auto-off` and `daily-limit` say nothing about the article. */
export const shortReason = (doubts: Doubt[], type?: NewsStoryType): string => {
  for (const code of ORDER) {
    const found = doubts.find((doubt) => doubt.code === code)
    if (!found) continue
    if (code === 'type') return BY_TYPE[type as NewsStoryType] ?? 'Confirm it'
    return BY_KIND[found.kind ?? ''] ?? SHORT[code] ?? 'Check the text'
  }
  return 'Ready to publish'
}

const RELATED: Record<string, RegExp> = {
  date: /date/i,
  number: /date|episode|season/i,
  name: /cast|staff|title|studio/i,
}

const LABELS: Record<string, string> = {
  dates: 'Date given',
  studio: 'Studio',
  cast: 'Cast',
  staff: 'Staff',
  titles: 'Name quoted',
}

/** What the sources reported about the subject of a doubt. */
export const evidenceFor = (doubt: Doubt, facts: FactRow[]): FactRow[] => {
  const wanted = RELATED[doubt.kind ?? '']
  const found = wanted ? facts.filter(({ name }) => wanted.test(name)) : []
  return (found.length ? found : facts).slice(0, 4).map((row) => ({
    ...row,
    name: LABELS[row.name] ?? row.name,
    value:
      row.name === 'dates'
        ? row.value.split(', ').map(writtenDate).join(', ')
        : row.value,
  }))
}
