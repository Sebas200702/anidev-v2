/**
 * Queue items the add-to-queue buttons and picker create.
 *
 * @module domains/player/utils/queue-add/util
 * @remarks
 * Items are keyed like the ones the episode and chapter pages build, so the
 * queue reducer recognises an episode already queued and never adds it
 * twice. They are user items: a change of context never drops them.
 */
import type { EpisodeItem, MangaItem } from '@player/types'
import { createMangaItem } from '@player/utils/manga-item'

/** What a button or the picker knows about one episode. */
export interface EpisodeQueueInput {
  malId: number
  number: number
  /** Episode title; "Episode N" when missing. */
  title?: string
  animeTitle: string
  artworkUrl?: string
}

/** What a button or the picker knows about one chapter. */
export interface ChapterQueueInput {
  malId: number
  chapterId: string
  number: number
  /** Manga title. */
  title: string
  language: string
  artworkUrl?: string
  mangaType?: string
  volume?: number | null
}

/** Builds the user queue item of one episode. */
export const createEpisodeQueueItem = (
  input: EpisodeQueueInput
): EpisodeItem => {
  const resourceId = `episode:${input.malId}:${input.number}`
  return {
    uid: resourceId,
    kind: 'episode',
    resourceId,
    title: input.title || `Episode ${input.number}`,
    subtitle: input.animeTitle,
    artworkUrl: input.artworkUrl || undefined,
    transition: { crossfadeSeconds: 0, autoAdvance: false },
    context: { kind: 'anime', id: String(input.malId) },
    origin: 'user',
    payload: { malId: input.malId, episodeId: '', number: input.number },
  }
}

/** Builds the user queue item of one chapter. */
export const createChapterQueueItem = (
  input: ChapterQueueInput
): MangaItem => ({
  ...createMangaItem({
    malId: input.malId,
    chapterId: input.chapterId,
    chapterNumber: input.number,
    language: input.language,
    title: input.title,
    artworkUrl: input.artworkUrl,
    mangaType: input.mangaType,
    volume: input.volume,
  }),
  origin: 'user',
})
