/**
 * @module domains/news/tools/person-dossier/tool
 */
import { defineTool } from '@ai/tools'
import { int32IdSchema } from '@shared/schemas/query-schema'
import { z } from 'zod'
import { line } from '@news/tools/shared'
import { personDossier } from './dossier'

const text = z.string().nullable()

export const personDossierTool = defineTool({
  name: 'person_dossier',
  description:
    'One staff member or voice actor by id: birth, death and up to 8 best ' +
    'known works with role, id and year. One call is enough.',
  inputSchema: z.object({ id: int32IdSchema }),
  outputSchema: z.object({
    name: z.string(),
    born: text,
    died: text,
    birthplace: text,
    works: z.array(
      z.object({
        type: z.string(),
        id: z.number(),
        title: z.string(),
        year: z.number().nullable(),
        role: z.string(),
      })
    ),
  }),
  zeroMeansUnknown: ['year'],
  timeoutMs: 15_000,
  toLines: ({ name, born, died, birthplace, works }) => [
    ['name: ' + name, born && `born ${born}`, died && `died ${died}`]
      .filter(Boolean)
      .join(', '),
    ...line('birthplace', birthplace),
    ...works.map(
      ({ type, id, title, year, role }) =>
        `work: ${type} ${id} ${title}` +
        (year ? ` (${year})` : '') +
        `, ${role}`
    ),
  ],
  run: ({ id }) => personDossier(id),
})
