/**
 * Body of an article: typed blocks of plain text, never HTML.
 *
 * @module domains/news/schemas/news-body-schema
 */
import { z } from 'zod'

const HTML_TAG = /<\/?[a-z!][^>]*>/i

export const plainText = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((value) => !HTML_TAG.test(value), 'HTML is not allowed')

export const newsBlockSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('paragraph'), text: plainText(4000) }),
  z.object({ type: z.literal('heading'), text: plainText(200) }),
  z.object({
    type: z.literal('list'),
    items: z.array(plainText(500)).min(1).max(50),
  }),
  z.object({ type: z.literal('note'), text: plainText(1000) }),
  // Filled by the page from the main linked entry, so no id lives here.
  z.object({
    type: z.literal('catalog'),
    section: z.enum(['synopsis', 'seasons', 'staff', 'cast', 'songs']),
  }),
  z.object({
    type: z.literal('trailer'),
    youtubeId: z.string().regex(/^[\w-]{11}$/),
  }),
  // Chosen by an editor: an image of the main entry, by its media id.
  z.object({
    type: z.literal('artwork'),
    place: z.enum(['opening', 'inline']),
    mediaId: z.number().int().positive(),
  }),
])

export const newsBodySchema = z.array(newsBlockSchema).min(1).max(100)
