/**
 * What the news writer takes and answers.
 *
 * @module domains/ai/agents/news-writer/schema
 */
import { cleanText } from '@lib/ai'
import { z } from 'zod'

const fact = z.object({ id: z.string().min(1), text: z.string().min(1) })

export const newsWriterInputSchema = z.object({
  storyType: z.enum([
    'announcement',
    'date',
    'trailer',
    'cast',
    'music',
    'interview',
    'obituary',
    'industry',
    'other',
  ]),
  language: z.enum(['es', 'en']),
  /** Checked facts of the news sources. */
  facts: z.array(fact).min(1).max(40),
  /** Facts of our catalog about the linked entries. */
  catalog: z.array(fact).max(40),
  sources: z.array(z.string().min(1)).max(10),
})

const LINK = /https?:\/\/|www\./i

/** Plain text: no link and no markup. */
export const plain = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((text) => !LINK.test(text) && cleanText(text) === text)

export const newsArticleSchema = z.strictObject({
  headline: plain(140),
  standfirst: plain(300),
  body: z
    .array(
      z.strictObject({
        subheading: plain(100).nullable(),
        text: plain(1500),
        factIds: z.array(z.string()),
      })
    )
    .min(1)
    .max(8),
})
