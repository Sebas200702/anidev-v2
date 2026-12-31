/**
 * @module domains/news/tools/check-facts/tool
 */
import { defineTool } from '@ai/tools'
import { int32IdSchema } from '@shared/schemas/query-schema'
import { z } from 'zod'
import { checkFacts } from './check'
import { RELATIONS } from './types'

export const checkFactsTool = defineTool({
  name: 'check_facts',
  description:
    'Checks up to 12 claims of one entry. voice is "Character: Actor"; dates ' +
    'are 2027-04-03, 2027-04 or 2027. "unknown" is no denial.',
  inputSchema: z.object({
    subject: z.object({
      type: z.enum(['anime', 'manga', 'staff', 'character']),
      id: int32IdSchema,
    }),
    facts: z
      .array(
        z.object({
          relation: z.enum(RELATIONS),
          value: z.string().trim().min(1).max(160),
        })
      )
      .min(1)
      .max(12),
  }),
  outputSchema: z.object({
    results: z.array(
      z.object({
        relation: z.string(),
        value: z.string(),
        verdict: z.string(),
        catalog: z.string().nullable(),
      })
    ),
  }),
  timeoutMs: 15_000,
  toLines: ({ results }) =>
    results.map(
      ({ relation, value, verdict, catalog }) =>
        `${verdict} ${relation} "${value}"` +
        (catalog ? `; catalog: ${catalog}` : '')
    ),
  run: async ({ subject, facts }) => ({
    results: await checkFacts(subject, facts),
  }),
})
