/**
 * @module domains/anime/tools/anime-by-id/tool
 * @remarks Reads through `animeService`, whose repository hides adult entries.
 */
import { defineTool } from '@ai/tools'
import { animeService } from '@anime/services/anime'
import { inputSchema, outputSchema } from './schema'

export const animeByIdTool = defineTool({
  name: 'anime_by_id',
  description: 'Facts of one anime by its MyAnimeList id.',
  inputSchema,
  outputSchema,
  zeroMeansUnknown: ['year'],
  run: async ({ id }) => (await animeService.getAnimeDetails(id)).value,
})
