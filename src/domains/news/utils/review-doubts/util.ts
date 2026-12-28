/**
 * Which doubt names the article in the list, in a few words. Pure.
 *
 * @module domains/news/utils/review-doubts/util
 */
import type { NewsStoryType } from '@news/types'
import {
  asHeld,
  isBlocking,
  isReportedDate,
  rankOf,
  type Story,
} from './severity'
import type { Doubt, DoubtCode } from '@news/utils/news-doubts'

/** A text of the article that can be marked. */
export interface Field {
  key: string
  text: string
}

const SHORT: Partial<Record<DoubtCode, string>> = {
  deceased: 'Names somebody who died',
  'no-facts': 'Not enough facts',
  'facts-changed': 'Facts changed',
  unconfirmed: 'Main fact not verified',
  flag: 'Check the text',
  contact: 'Remove a contact',
  adult: 'Adult entry',
  'sources-changed': 'Sources changed',
  'no-entry': 'Pick a catalog entry',
  template: 'Write the article',
  'no-artwork': 'No artwork',
  language: 'Not in English',
  empty: 'Text missing',
  error: 'Check failed',
  'no-reading': 'Nobody has checked it yet',
  unsupported: 'Check against sources',
  orders: 'Check the text',
  cut: 'Sentences were cut',
}

const BY_KIND: Record<string, string> = {
  date: 'Check the date',
  name: 'Check a name',
  number: 'Check a number',
  claim: 'Check a claim',
  quote: 'Check a quote',
  'source-conflict': 'Sources disagree',
  known: 'Old fact told as news',
  copied: 'Reword a copied sentence',
  grave: 'Check a delicate sentence',
  denied: 'The source may deny it',
  time: 'Check the time',
  speech: 'Check who speaks',
  leans: 'Check a loose sentence',
  filler: 'Cut an empty sentence',
  unchecked: 'Changed text not checked',
}

/** The grave matter a story is about. */
const BY_TOPIC: Record<string, string> = {
  death: 'About a death: confirm it',
  health: 'About a health matter: confirm it',
  crime: 'About a crime: confirm it',
  person: 'About a person: confirm it',
  sentence: 'Check a delicate sentence',
}

/** The kinds only a person publishes. */
const BY_TYPE: Partial<Record<NewsStoryType, string>> = {
  obituary: 'Obituary: confirm it',
  interview: 'Interview: confirm it',
  industry: 'Industry news: confirm it',
  other: 'Other news: confirm it',
}

/** What the list knows of the story beyond its doubts. */
export interface Told extends Story {
  /** Distinct outlets that reported it. */
  sources?: number
}

const reasonOf = (
  doubt: Doubt,
  type: NewsStoryType | undefined,
  { sources, facts }: Told
) => {
  const { code, kind } = doubt
  if (code === 'type') {
    const own = BY_TYPE[type as NewsStoryType]
    return own ?? BY_TOPIC[kind ?? ''] ?? 'Confirm it'
  }
  if (code === 'unconfirmed' && sources === 1) return 'Only one source'
  if (isReportedDate(doubt, facts)) return 'Check the date'
  return BY_KIND[kind ?? ''] ?? SHORT[code] ?? 'Check the text'
}

/** Say nothing about the article. */
const SILENT = new Set(['auto-off', 'daily-limit', 'read-from', 'checked'])

/** @returns 0 when nothing is left to do, 1 with details only, 2 when it waits */
export const urgencyOf = (
  doubts: Doubt[],
  type?: NewsStoryType,
  story: Story = {}
): 0 | 1 | 2 => {
  const open = asHeld(doubts, type).filter(({ code }) => !SILENT.has(code))
  if (!open.length) return 0
  return open.some((doubt) => isBlocking(doubt, story)) ? 2 : 1
}

/** The most serious doubt: what blocks before what is a detail. */
export const shortReason = (
  doubts: Doubt[],
  type?: NewsStoryType,
  told: Told = {}
): string => {
  const [first] = asHeld(doubts, type)
    .filter((doubt) => !SILENT.has(doubt.code))
    .sort((a, b) => rankOf(a, told) - rankOf(b, told))
  return first ? reasonOf(first, type, told) : 'Ready to publish'
}
