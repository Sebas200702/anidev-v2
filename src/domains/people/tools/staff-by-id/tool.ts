/**
 * @module domains/people/tools/staff-by-id/tool
 * @remarks Reads through `personService`; a person is not a catalog entry, so
 * no parental floor applies.
 */
import { defineTool } from '@ai/tools'
import { personService } from '@people/services/person'
import { int32IdSchema } from '@shared/schemas/query-schema'
import { z } from 'zod'

export const staffByIdTool = defineTool({
  name: 'staff_by_id',
  description:
    'Profile of one staff member or voice actor by its MyAnimeList id.',
  inputSchema: z.object({ id: int32IdSchema }),
  outputSchema: z.object({
    malId: z.number(),
    name: z.string(),
    givenName: z.string().nullable(),
    familyName: z.string().nullable(),
    birthday: z.string().nullable(),
    gender: z.string().nullable(),
    about: z.string().nullable(),
  }),
  run: async ({ id }) => (await personService.getProfile(id)).value,
})
