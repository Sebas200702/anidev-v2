/**
 * @module domains/people/tools/staff-by-id/tool
 * @remarks Reads through `personService`. Parental floor: a person without one
 * voice role, credit or theme outside adult entries reads as missing.
 */
import { defineTool } from '@ai/tools'
import { personNotFound } from '@people/errors'
import { personService } from '@people/services/person'
import { int32IdSchema } from '@shared/schemas/query-schema'
import { z } from 'zod'

/**
 * The credit counts already leave adult entries out; the theme count does not,
 * so themes are read from the filtered list.
 *
 * @throws {DomainError} `PERSON_NOT_FOUND`
 */
const safeProfile = async (id: number) => {
  const { value } = await personService.getProfile(id)
  const { voices, animeCredits, mangaCredits } = value.counts
  if (voices + animeCredits + mangaCredits > 0) return value
  const themes = await personService.getMusic(id, { page: 1, limit: 1 })
  if (themes.value.total > 0) return value
  throw personNotFound(id)
}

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
  run: ({ id }) => safeProfile(id),
})
