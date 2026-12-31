/**
 * @module domains/news/tools/find-subject/tool
 */
import { defineTool } from '@ai/tools'
import { z } from 'zod'
import { findSubject } from './find'

export const findSubjectTool = defineTool({
  name: 'find_subject',
  description:
    'Start here: the catalog id of the work, person or character the news ' +
    'names. Give the whole name, and as hints a birth year, "age 80" with ' +
    '"died 2026-12-21", or a known work. "possible" is not proof.',
  inputSchema: z.object({
    name: z.string().trim().min(2).max(100),
    kind: z.enum(['work', 'person', 'character']).optional(),
    hints: z.array(z.string().max(100)).max(5).optional(),
  }),
  outputSchema: z.object({
    list: z.array(
      z.object({
        type: z.string(),
        id: z.number(),
        name: z.string(),
        year: z.number().nullable(),
        match: z.string(),
      })
    ),
  }),
  timeoutMs: 15_000,
  toLines: ({ list }) =>
    list.length
      ? list.map(({ type, id, name, year, match }) => {
          const word = type === 'staff' ? 'born' : 'from'
          const dated = year ? ` (${word} ${year})` : ''
          return `${match} ${type} ${id} ${name}${dated}`
        })
      : ['nothing has this whole name'],
  run: async (input) => ({ list: await findSubject(input) }),
})
