/**
 * What the catalog holds about the main work of a story, through the services
 * that apply the parental floor. Built from our fields, never a synopsis.
 *
 * @module domains/news/services/story-context/service
 */
import { mangaDetailsService } from '@manga/services/manga-detail'
import type { NewsEntityType } from '@news/types'
import type { CatalogContext } from '@news/utils/story-input'
import { animeContext } from './anime'
import { orNone } from './or-none'

const mangaContext = async (id: number): Promise<CatalogContext> => {
  const { value } = await mangaDetailsService.getMangaDetails(id)
  return {
    name: value.title,
    format: value.type && value.type !== 'Unknown' ? value.type : null,
    studios: [],
    source: null,
    sourceTitle: null,
    genres: value.genres,
    themes: value.themes,
    demographics: value.demographics,
    previous: [],
    announced: null,
    cast: [],
    staff: [],
    holds: {
      status: 'finished',
      titles: [value.title],
      cast: [],
      songs: [],
      trailerId: null,
    },
  }
}

export const storyContext = async ({
  type,
  id,
}: {
  type: NewsEntityType
  id: number
}): Promise<CatalogContext | null> => {
  if (type === 'anime') return orNone(animeContext(id), null)
  return type === 'manga' ? orNone(mangaContext(id), null) : null
}
