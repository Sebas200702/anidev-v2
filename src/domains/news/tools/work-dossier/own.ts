/**
 * Titles, status and dates of one entry. Both services hide adult entries and
 * throw for them.
 *
 * @module domains/news/tools/work-dossier/own
 */
import { animeFullService } from '@anime/services/anime-full'
import { mangaDetailsService } from '@manga/services/manga-detail'
import { known, knownDay, studioNames } from '@news/tools/shared'
import type { OwnFacts, WorkRef } from './types'

const UPCOMING = 'Not yet aired'

const animeFacts = async (id: number): Promise<OwnFacts> => {
  const { value } = await animeFullService.getAnimeFullByMalId(id)
  // An entry still to air carries a placeholder count.
  const isAired = value.status !== UPCOMING
  return {
    titles: value.titles
      .filter(({ type }) => type === 'english' || type === 'japanese')
      .map(({ title }) => title),
    status: known(value.status),
    from: knownDay(value.airedFrom),
    to: knownDay(value.airedTo),
    episodes: (isAired && value.episodes) || null,
    volumes: null,
    chapters: null,
    studios: await studioNames(value.producers),
  }
}

const mangaFacts = async (id: number): Promise<OwnFacts> => {
  const { value } = await mangaDetailsService.getMangaDetails(id)
  return {
    titles: [value.titleEnglish, value.titleJapanese].flatMap((t) => t ?? []),
    status: known(value.status),
    from: knownDay(value.publishedFrom),
    to: knownDay(value.publishedTo),
    episodes: null,
    volumes: value.volumes || null,
    chapters: value.chapters || null,
    studios: [],
  }
}

export const ownFacts = ({ type, id }: WorkRef) =>
  type === 'anime' ? animeFacts(id) : mangaFacts(id)
