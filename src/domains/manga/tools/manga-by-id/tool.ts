/**
 * @module domains/manga/tools/manga-by-id/tool
 * @remarks Reads through `mangaDetailsService`, which hides adult works.
 */
import { defineTool } from '@ai/tools'
import { mangaDetailsService } from '@manga/services/manga-detail'
import { inputSchema, outputSchema } from './schema'

export const mangaByIdTool = defineTool({
  name: 'manga_by_id',
  description: 'Facts of one manga or novel by its MyAnimeList id.',
  inputSchema,
  outputSchema,
  zeroMeansUnknown: ['year', 'chapters', 'volumes'],
  run: async ({ id }) => (await mangaDetailsService.getMangaDetails(id)).value,
})
