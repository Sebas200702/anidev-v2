/**
 * What the catalog holds about the main work of a story, through the services
 * that apply the parental floor. Built from our fields; of the synopsis, only a
 * short premise reaches a model (`@news/utils/story-input/premise`).
 *
 * @module domains/news/services/story-context/service
 */
import type { NewsEntityType } from '@news/types'
import type { CatalogContext } from '@news/utils/story-input'
import { namedVoices } from '@news/utils/voices'
import { animeContext } from './anime'
import { mangaContext } from './manga'
import { orNone } from './or-none'

/** @param signals - Of the story: they say which of several voices it is */
export const storyContext = async (
  { type, id }: { type: NewsEntityType; id: number },
  signals: { facts: unknown }[] = []
): Promise<CatalogContext | null> => {
  if (type === 'anime') {
    const isNamed = namedVoices(signals.map(({ facts }) => facts))
    return orNone(animeContext(id, isNamed), null)
  }
  return type === 'manga' ? orNone(mangaContext(id), null) : null
}
