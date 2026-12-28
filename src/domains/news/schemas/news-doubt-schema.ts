/**
 * Contract of `news_article.doubts`: why it waits for a person.
 *
 * @module domains/news/schemas/news-doubt-schema
 */
import { z } from 'zod'

const stored = z.array(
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
      // Written until 2026-12; rows keep it.
      'headline',
      'unconfirmed',
      'contact',
      'orders',
      'deceased',
      'unsupported',
      'no-facts',
      'facts-changed',
      'cut',
      'checked',
      'read-from',
    ]),
    kind: z.string().optional(),
    quote: z.string().optional(),
    detail: z.string().optional(),
  })
)

/** `read-from` is bookkeeping: no page shows it. */
export const newsDoubtsSchema = stored.transform((doubts) =>
  doubts.filter(({ code }) => code !== 'read-from')
)
