/**
 * @module domains/people/tools/character-by-id/tool
 * @remarks Reads through `characterService`, which hides characters that only
 * appear in adult anime.
 */
import { defineTool } from '@ai/tools'
import { characterService } from '@people/services/character'
import { int32IdSchema } from '@shared/schemas/query-schema'
import { z } from 'zod'

export const characterByIdTool = defineTool({
  name: 'character_by_id',
  description: 'Profile of one fictional character by its MyAnimeList id.',
  inputSchema: z.object({ id: int32IdSchema }),
  outputSchema: z.object({
    malId: z.number(),
    name: z.string(),
    nameKanji: z.string().nullable(),
    about: z.string().nullable(),
    gender: z.string().nullable(),
    age: z.string().nullable(),
  }),
  run: async ({ id }) => (await characterService.getProfile(id)).value,
})
