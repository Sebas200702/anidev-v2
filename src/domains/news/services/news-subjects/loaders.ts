/**
 * One read per entity type, through the services that already apply the
 * parental floor.
 *
 * @module domains/news/services/news-subjects/loaders
 */
import { animeService } from '@anime/services/anime'
import { animeFullService } from '@anime/services/anime-full'
import { animeBackdropService } from '@anime/services/anime-backdrop'
import { mangaBackdropService } from '@manga/services/manga-backdrop'
import { mangaDetailsService } from '@manga/services/manga-detail'
import { buildMediaUrl } from '@media/mappers/media-url'
import { musicService } from '@music/services/music'
import type { NewsEntityType } from '@news/types'
import { characterService } from '@people/services/character'
import { personService } from '@people/services/person'
import { buildCharacterHref, buildPersonHref } from '@people/utils/people-href'
import { producerDetailsService } from '@producer/services/producer-details'
import { buildCatalogHref, buildNamedEntityHref } from '@utils/entity-route'
import type { NewsSubject } from './types'

type Loaded = Omit<NewsSubject, 'type' | 'id'>

const cover = (entity: string, id: number, type = 'poster') =>
  buildMediaUrl({ entity, entity_id: id, type, size: 'large' })

const titles = (list: readonly { title: string; type: string }[]) => {
  const of = (type: string) =>
    list.find((entry) => entry.type === type)?.title ?? null
  return { titleEnglish: of('english'), titleJapanese: of('japanese') }
}

const producer =
  (section: 'studio' | 'magazine') =>
  async (id: number): Promise<Loaded> => {
    const { value } = await producerDetailsService.getProducerDetails(id)
    return {
      name: value.name,
      href: buildNamedEntityHref(section, id, value.name),
      coverUrl: cover('producer', id, 'logo'),
      artUrl: null,
    }
  }

export const SUBJECT_LOADERS: Record<
  NewsEntityType,
  (id: number) => Promise<Loaded>
> = {
  anime: async (id) => {
    const { value } = await animeService.getAnimeDetails(id)
    return {
      name: value.title,
      ...titles((await animeFullService.getAnimeFullByMalId(id)).value.titles),
      href: buildCatalogHref('anime', id, value.title),
      coverUrl: cover('anime', id),
      artUrl: (await animeBackdropService.getBackdropUrl([id])) ?? null,
    }
  },
  manga: async (id) => {
    const { value } = await mangaDetailsService.getMangaDetails(id)
    return {
      name: value.title,
      titleEnglish: value.titleEnglish,
      titleJapanese: value.titleJapanese,
      href: buildCatalogHref('manga', id, value.title),
      coverUrl: cover('manga', id, 'cover'),
      artUrl: (await mangaBackdropService.getWorkBackdropUrl(id, [])) ?? null,
    }
  },
  music: async (id) => {
    const { value } = await musicService.getMusicDetailsById(id)
    return {
      name: value.title,
      href: buildCatalogHref('music', id, value.title),
      coverUrl: buildMediaUrl({
        entity: 'music',
        entity_id: id,
        type: 'cover',
      }),
      artUrl: null,
    }
  },
  character: async (id) => {
    const { value } = await characterService.getProfile(id)
    return {
      name: value.name,
      href: buildCharacterHref({ malId: id, name: value.name }),
      coverUrl: cover('character', id, 'image'),
      artUrl: null,
    }
  },
  staff: async (id) => {
    const { value } = await personService.getProfile(id)
    return {
      name: value.name,
      href: buildPersonHref({ malId: id, name: value.name }),
      coverUrl: cover('staff', id, 'image'),
      artUrl: null,
    }
  },
  producer: producer('studio'),
  magazine: producer('magazine'),
}
