/**
 * Contract of `news_article.check_flags`: what the reviewer should look at.
 *
 * @module domains/news/schemas/news-check-flag-schema
 */
import { z } from 'zod'

export const newsCheckFlagSchema = z.object({
  kind: z.enum([
    'number',
    'date',
    'quote',
    'name',
    'phrase',
    'spelling',
    'fact-id',
    'no-fact',
    'source-conflict',
    /** Known before, told as news. */
    'known',
    /** Words of a page that no edit could change. */
    'copied',
    /** Time counted from the day of the source. */
    'time',
    /** The first person of somebody the text does not name. */
    'speech',
    /** Points at a sentence that went. */
    'leans',
    /** Tells nothing. */
    'filler',
  ]),
  /** What was found; empty for `no-fact`. */
  text: z.string(),
  /** Index in the stored `body`, a part of the head, or the whole article. */
  block: z.union([
    z.number().int().min(0),
    z.enum(['headline', 'standfirst']),
    z.null(),
  ]),
})

export const newsCheckFlagsSchema = z.array(newsCheckFlagSchema)
