/**
 * @module domains/ai/agents/news-checker/types
 */
import type { z } from 'zod'
import type { newsCheckerInputSchema, newsCheckerOutputSchema } from './schema'

export type NewsCheckerInput = z.input<typeof newsCheckerInputSchema>
export type NewsReadingResult = z.output<typeof newsCheckerOutputSchema>
export type NewsCheckerAnswer = NewsReadingResult['answers'][number]
