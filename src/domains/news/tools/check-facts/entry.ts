/**
 * The catalog values of an anime or a manga, through services that hide adult
 * entries and throw for them.
 *
 * @module domains/news/tools/check-facts/entry
 */
import { animeCharacterService } from '@anime/services/anime-characters'
import { animeFullService } from '@anime/services/anime-full'
import { animeStaffService } from '@anime/services/anime-staff'
import { mangaPageService } from '@manga/services/manga-page'
import { seasonsIn } from '@news/utils/news-meaning/seasons'
import { known, knownDay, studioNames } from '@news/tools/shared'
import type { EntryFacts } from './types'

export const EMPTY: Omit<EntryFacts, 'type'> = {
  names: {},
  premiere: null,
  episodes: null,
  season: null,
  born: null,
  died: null,
  voices: [],
  works: [],
  isAired: true,
}

const STAFF = {
  director: 'Director',
  series_composition: 'Series Composition',
  character_design: 'Character Design',
  author: 'Original Creator',
}

const japanese = <T extends { language: string }>(voices: T[] = []) =>
  voices.filter(({ language }) => language === 'Japanese')

export const animeEntry = async (id: number): Promise<EntryFacts> => {
  const { value } = await animeFullService.getAnimeFullByMalId(id)
  const options = { animeKnown: true }
  const [staff, characters] = await Promise.all([
    animeStaffService.getAnimeStaff(id, options),
    animeCharacterService.getAnimeCharacters(id, options),
  ])
  const holders = (role: string) =>
    staff.value
      .filter(({ positions }) => positions.includes(role))
      .map(({ person }) => person.name)
  const from = known(value.source)
  const titles = [value.title, ...value.titles.map(({ title }) => title)]
  return {
    ...EMPTY,
    type: 'anime',
    names: {
      ...Object.fromEntries(
        Object.entries(STAFF).map(([key, role]) => [key, holders(role)])
      ),
      studio: await studioNames(value.producers),
      source: from ? [from] : [],
    },
    premiere: knownDay(value.airedFrom),
    episodes: value.episodes || null,
    season: titles.flatMap((title) => seasonsIn(title))[0]?.season ?? null,
    voices: characters.value.map(({ name, voiceActors }) => ({
      character: name ?? '',
      actors: japanese(voiceActors ?? []).map(({ person }) => person.name),
    })),
    isAired: value.status !== 'Not yet aired',
  }
}

export const mangaEntry = async (id: number): Promise<EntryFacts> => {
  const { value } = await mangaPageService.getMangaPage(id)
  const { full } = value
  const magazine = known(full.serialization)
  const from = known(full.source)
  return {
    ...EMPTY,
    type: 'manga',
    names: {
      // Whatever the credit says: an artist is an author too.
      author: full.staff.map(({ name }) => name),
      magazine: magazine ? [magazine] : [],
      source: from ? [from] : [],
    },
    premiere: knownDay(full.publishedFrom),
  }
}
