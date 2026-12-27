/**
 * What the catalog holds about the main work of a story, through the services
 * that apply the parental floor. Built from our fields, never a synopsis.
 *
 * @module domains/news/services/story-context/service
 */
import type { NewsEntityType } from '@news/types'
import type { CatalogContext } from '@news/utils/story-input'
import { animeContext } from './anime'
import { mangaContext } from './manga'
import { orNone } from './or-none'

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
