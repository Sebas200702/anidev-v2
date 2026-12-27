/**
 * The facts a draft is written from, as stored with it.
 *
 * @module domains/news/services/composer/mark
 */
import type { StoryRecord } from '@news/repositories/news-draft'
import { factsMark } from '@news/utils/facts-mark'

export const markOf = ({ facts, signals }: StoryRecord) => ({
  detail: facts,
  kind: factsMark(signals),
})
