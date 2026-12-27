/**
 * @module domains/ai/agents/news-writer/types
 */
import type { z } from 'zod'
import type { newsArticleSchema, newsWriterInputSchema } from './schema'

export type NewsWriterInput = z.input<typeof newsWriterInputSchema>
export type NewsArticle = z.output<typeof newsArticleSchema>
