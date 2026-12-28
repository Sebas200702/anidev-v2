/**
 * When the system may publish by itself: only with the switch at `true`, and
 * never what a person asked for.
 *
 * @module domains/news/services/composer/auto
 */
import { env } from '@config/env'
import { newsDraftRepository } from '@news/repositories/news-draft'
import { DAILY_AUTO_LIMIT } from '@news/utils/news-doubts'
import type { Mode } from './blocker'

export const isAutoOn = (): boolean => env.NEWS_AUTO_PUBLISH === 'true'

export const mayPublish = (mode: Mode): boolean =>
  mode === 'compose' && isAutoOn()

export const isDayFull = async (): Promise<boolean> =>
  (await newsDraftRepository.publishedToday()) >= DAILY_AUTO_LIMIT
