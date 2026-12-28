/**
 * The catalog side of an article: names, pages and artwork by id. Nothing
 * here is stored with the news, so cards show current data.
 *
 * @module domains/news/services/news-subjects/service
 */
import { animeFullService } from '@anime/services/anime-full'
import { mangaDetailsService } from '@manga/services/manga-detail'
import { newsArtworkService } from '@news/services/news-artwork'
import { studioNames } from '@news/services/studio-names'
import type { NewsBlock, NewsEntity } from '@news/types'
import { DomainError } from '@shared/errors/app-error'
import { SUBJECT_LOADERS } from './loaders'
import type { NewsArtwork, NewsSubject, NewsSubjectCard } from './types'

const NO_ARTWORK: NewsArtwork = { hero: null, inline: [] }

/** A hidden or missing entry is `null`; an outage is thrown. */
const orNull = async <T>(read: () => Promise<T>): Promise<T | null> => {
  try {
    return await read()
  } catch (error) {
    if (error instanceof DomainError) return null
    throw error
  }
}

const get = (entity: NewsEntity | null): Promise<NewsSubject | null> => {
  if (!entity) return Promise.resolve(null)
  const { type, id } = entity
  return orNull(async () => ({
    type,
    id,
    ...(await SUBJECT_LOADERS[type](id)),
  }))
}

const known = (value: string | number | null) =>
  value && value !== 'Unknown' ? value : null

const facts = async ({ type, id }: NewsSubject) => {
  if (type === 'anime') {
    const { value } = await animeFullService.getAnimeFullByMalId(id)
    const studios = await studioNames(value.producers)
    return {
      meta: [known(value.type), known(value.year)].filter(Boolean).join(' · '),
      company: studios.join(', '),
    }
  }
  if (type === 'manga') {
    const { value } = await mangaDetailsService.getMangaDetails(id)
    return {
      meta: [known(value.type), known(value.year)].filter(Boolean).join(' · '),
      company: value.serialization,
    }
  }
  return { meta: null, company: null }
}

export const newsSubjectService = {
  get,

  async getCard(entity: NewsEntity | null): Promise<NewsSubjectCard | null> {
    const subject = await get(entity)
    if (!subject) return null
    const found = await orNull(() => facts(subject))
    return {
      ...subject,
      meta: found?.meta || null,
      company: found?.company || null,
    }
  },

  /**
   * The images an editor chose in the body, and no others: nothing is picked
   * here. An id that is not of this entry is ignored.
   */
  async artwork(
    subject: NewsEntity | null,
    body: NewsBlock[]
  ): Promise<NewsArtwork> {
    const chosen = body.flatMap((b) => (b.type === 'artwork' ? [b] : []))
    if (chosen.length === 0) return NO_ARTWORK
    const options = await newsArtworkService.options(subject)
    const urls = new Map(options.map((image) => [image.id, image.url]))
    const of = (place: 'opening' | 'inline') =>
      chosen.flatMap((b) => {
        const url = b.place === place ? urls.get(b.mediaId) : undefined
        return url ? [url] : []
      })
    return { hero: of('opening')[0] ?? null, inline: of('inline') }
  },
}
