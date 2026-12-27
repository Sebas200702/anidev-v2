/**
 * Contract of `news_article.doubts`: why it waits for a person.
 *
 * @module domains/news/schemas/news-doubt-schema
 */
import { z } from 'zod'

export const newsDoubtsSchema = z.array(
  z.object({
    code: z.enum([
      'flag',
      'template',
      'type',
      'no-entry',
      'adult',
      'language',
      'empty',
      'no-artwork',
      'reading',
      'no-reading',
      'sources-changed',
      'error',
      'auto-off',
      'daily-limit',
      'headline',
      'contact',
      'no-facts',
    ]),
    kind: z.string().optional(),
    quote: z.string().optional(),
    detail: z.string().optional(),
  })
)
