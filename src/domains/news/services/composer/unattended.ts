/**
 * The run nobody reviews: what may not be published costs no model, and a draft
 * that failed is tried once more later, by the next author, then discarded; news
 * nobody could read or check waits for as long as it is news.
 *
 * @module domains/news/services/composer/unattended
 */
import { env } from '@config/env'
import {
  newsDraftRepository,
  type StoryRecord,
} from '@news/repositories/news-draft'
import { DAILY_AUTO_LIMIT, type Doubt } from '@news/utils/news-doubts'
import type { StoryInput } from '@news/utils/story-input'
import { logger } from '@utils/logger-util'
import type { Mode } from './blocker'
import { isSensitive, type Outcome, outcomeOf } from './outcome'
import { noteFailed } from './tries'
import type { ReadStory } from './sources'

/** Unpublished after these days, it is no longer news. */
const NEWS_DAYS_MS = 7 * 86_400_000

export const isUnattended = (mode: Mode): boolean =>
  mode === 'compose' && env.NEWS_AUTO_PUBLISH === 'true'

export const isDayFull = async (): Promise<boolean> =>
  (await newsDraftRepository.publishedToday()) >= DAILY_AUTO_LIMIT

/** Known before any request. @returns Why it is never published, or `null` */
export const refusal = (
  { type, signals, newsAtMs }: StoryRecord,
  built: StoryInput
): 'sensitive' | 'too-old' | null => {
  if (newsAtMs != null && Date.now() - newsAtMs >= NEWS_DAYS_MS)
    return 'too-old'
  const headlines = signals.flatMap(({ title }) => (title ? [title] : []))
  return isSensitive(type, headlines, built) ? 'sensitive' : null
}

/** @returns What is done with it now; a retry that is spent is a discard */
export const settleOutcome = async (
  { id, signals }: StoryRecord,
  { sources }: ReadStory,
  doubts: Doubt[]
): Promise<Outcome> => {
  const outcome = outcomeOf(doubts)
  const reasons = [...new Set(doubts.map(({ code }) => code))]
  if (outcome === 'publish') return outcome
  if (outcome !== 'discard') {
    const urls = signals.flatMap(({ url }) => (url ? [url] : []))
    const isAgain = await noteFailed(urls, sources?.pages ?? [], {
      model: outcome === 'text' ? sources?.article?.modelName : undefined,
    })
    logger.info({ storyId: id, reasons, isAgain }, 'News article held')
    if (isAgain) return outcome
  }
  logger.info({ storyId: id, reasons }, 'News article discarded')
  return 'discard'
}

/** @returns When its doubts end it, or that it is tried again `later` */
export const finalOf = async (
  story: StoryRecord,
  read: ReadStory,
  foreseen: Doubt[]
): Promise<'later' | ((doubts: Doubt[]) => boolean)> => {
  const outcome = await settleOutcome(story, read, foreseen)
  if (outcome === 'unread' || outcome === 'text') return 'later'
  // Stored in between, one that only waits for tomorrow stays a draft.
  return (doubts) => outcome === 'discard' || outcomeOf(doubts) !== 'unread'
}
