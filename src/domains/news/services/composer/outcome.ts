/**
 * What becomes of a draft nobody will review: it publishes, is tried again
 * later, or is discarded. Pure.
 *
 * @module domains/news/services/composer/outcome
 */
import {
  type Doubt,
  type DoubtCode,
  isForPeople,
} from '@news/utils/news-doubts'
import type { StoryInput } from '@news/utils/story-input'
import { sensitiveIn } from '@news/utils/support/sensitive'
import type { NewsStoryType } from '@news/types'

/** `unread`: a check could not run. `text`: the article itself failed. */
export type Outcome = 'publish' | 'unread' | 'text' | 'discard'

/** Nothing a later round does would change these. */
const FINAL = new Set<DoubtCode>([
  'type',
  'adult',
  'orders',
  'no-entry',
  'no-facts',
])
const PASSING = new Set<DoubtCode>([
  'no-reading',
  'error',
  'sources-changed',
  'daily-limit',
])

export const outcomeOf = (doubts: readonly Doubt[]): Outcome => {
  const codes = doubts.map(({ code }) => code).filter((code) => code !== 'cut')
  if (!codes.length) return 'publish'
  if (codes.some((code) => FINAL.has(code))) return 'discard'
  return codes.some((code) => PASSING.has(code)) ? 'unread' : 'text'
}

/** Deaths, health, conduct, and the kinds that only a person publishes. */
export const isSensitive = (
  type: NewsStoryType,
  headlines: string[],
  story: StoryInput
): boolean =>
  isForPeople(type) ||
  story.events.some((event) => event === 'death' || event === 'business') ||
  sensitiveIn(headlines, story, [], true) !== null
