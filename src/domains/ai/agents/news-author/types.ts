/**
 * @module domains/ai/agents/news-author/types
 */
import type { z } from 'zod'
import type { Reading } from './claim-line'
import type { newsAuthorOutputSchema } from './schema'

/** The article of a reading, each paragraph with the places it rests on. */
export type PageArticle = Omit<
  z.output<typeof newsAuthorOutputSchema>,
  'claims'
>

export interface Authored extends Reading {
  article: PageArticle
}
