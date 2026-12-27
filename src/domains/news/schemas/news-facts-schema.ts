/**
 * Facts read from one source item: flat, short values only.
 *
 * @module domains/news/schemas/news-facts-schema
 */
import { z } from 'zod'

const value = z.union([z.string().max(500), z.number(), z.boolean(), z.null()])

/** Contract of `news_signal.facts`; the table also caps it at 8 KiB. */
export const newsFactsSchema = z.record(
  z.string().min(1).max(64),
  z.union([value, z.array(value).max(50)])
)
