/**
 * @module domains/ai/agents/news-author/schema
 */
import { z } from 'zod'
import { plain } from '@ai/agents/news-writer/schema'

export const newsAuthorOutputSchema = z.strictObject({
  claims: z.array(z.string()).max(40),
  headline: plain(140),
  standfirst: plain(300),
  body: z
    .array(
      z.strictObject({
        subheading: plain(100).nullable(),
        text: plain(1500),
        /** `S1P2` for a paragraph of a page, `C1` for a catalog line. */
        places: z.array(z.string().max(8)).max(30),
      })
    )
    .min(1)
    .max(8),
})
