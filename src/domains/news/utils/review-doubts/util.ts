/**
 * Where each stored doubt is shown, and which one names the article in the
 * list. Every doubt lands in exactly one place. Pure.
 *
 * @module domains/news/utils/review-doubts/util
 */
import type { NewsStoryType } from '@news/types'
import type { Doubt, DoubtCode } from '@news/utils/news-doubts'
import { doubtLabel } from '@news/utils/news-doubts/labels'
import type { FactRow } from '@news/utils/review-view'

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
  'deceased',
  'no-facts',
  'facts-changed',
  'reading',
  'unconfirmed',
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
  deceased: 'Names somebody who died',
  'no-facts': 'Not enough facts',
  'facts-changed': 'Facts changed',
  unconfirmed: 'Only one source',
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
  known: 'Old fact told as news',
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
  name: /cast|staff|title|studio|announced|work/i,
}

/** What the sources reported about the subject of a doubt. */
export const evidenceFor = (doubt: Doubt, facts: FactRow[]): FactRow[] => {
  const wanted = RELATED[doubt.kind ?? '']
  const found = wanted ? facts.filter(({ name }) => wanted.test(name)) : []
  return (found.length ? found : facts).slice(0, 4)
}

/** One note per text: its reasons once, and each related fact once. */
export const noteOf = (doubts: Doubt[], facts: FactRow[]) => ({
  reasons: [
    ...new Map(
      doubts.map((doubt) => [
        `${doubtLabel(doubt)}|${doubt.detail ?? ''}`,
        { label: doubtLabel(doubt), detail: doubt.detail },
      ])
    ).values(),
  ],
  facts: [...new Set(doubts.flatMap((doubt) => evidenceFor(doubt, facts)))],
})
