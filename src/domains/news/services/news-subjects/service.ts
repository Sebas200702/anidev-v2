/**
 * The catalog side of an article: names, pages and artwork by id. Nothing
 * here is stored with the news, so cards show current data.
 *
 * @module domains/news/services/news-subjects/service
 */
import { animeFullService } from '@anime/services/anime-full'
import { animeMediaService } from '@anime/services/anime-media'
import { mangaDetailsService } from '@manga/services/manga-detail'
import type { NewsEntity } from '@news/types'
import { DomainError } from '@shared/errors/app-error'
import { SUBJECT_LOADERS } from './loaders'
import type { NewsArtwork, NewsSubject, NewsSubjectCard } from './types'

const INLINE_IMAGES = 2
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
    const studios = value.producers.filter((p) => p.role === 'studio')
    return {
      meta: [known(value.type), known(value.year)].filter(Boolean).join(' · '),
      company: studios.map((p) => p.name).join(', '),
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

  /** Opening art and the images between paragraphs; only anime have both. */
  async artwork(subject: NewsEntity | null): Promise<NewsArtwork> {
    if (!subject) return NO_ARTWORK
    if (subject.type !== 'anime') {
      const found = await get(subject)
      return { hero: found?.artUrl ?? null, inline: [] }
    }
    const page = await orNull(() =>
      animeMediaService.getMediaPage({ malId: subject.id, page: 1, limit: 100 })
    )
    const list = page?.value.list ?? []
    const of = (type: string) =>
      list.filter((item) => item.mediaType === type).map((item) => item.url)
    const backgrounds = of('background')
    const hero = backgrounds[0] ?? of('banner')[0] ?? null
    return { hero, inline: backgrounds.slice(1, 1 + INLINE_IMAGES) }
  },
}
