/**
 * Rows of the add-to-queue picker, each with the queue item it adds.
 *
 * @module domains/player/utils/queue-add/picker
 * @remarks
 * Items are built once when the list arrives, so "add all" and "add the
 * chosen ones" only filter.
 */
import { clientText } from '@shared/i18n/translate/client'
import type {
  AnimeQueueAdd,
  MangaQueueAdd,
} from '@components/queue-add-button/request'
import type { MediaItem } from '@player/types'
import type { PickerChapter, PickerEpisode } from './types'
import { createChapterQueueItem, createEpisodeQueueItem } from './util'

/** One selectable row. */
export interface PickerEntry {
  /** The item's resource id. */
  key: string
  /** Short mono label (`EP 7`, `CH 118`). */
  label: string
  title: string
  item: MediaItem
}

/** Rows of an anime's episodes. */
export const toEpisodeEntries = (
  anime: AnimeQueueAdd,
  episodes: readonly PickerEpisode[]
): PickerEntry[] =>
  episodes.map((episode) => {
    const item = createEpisodeQueueItem({
      malId: anime.malId,
      number: episode.number,
      title: episode.title,
      animeTitle: anime.title,
      artworkUrl: episode.imageUrl ?? anime.artworkUrl,
    })
    return {
      key: item.resourceId,
      label: clientText('EP {number}', { number: episode.number }),
      title: item.title,
      item,
    }
  })

/** Rows of a manga's chapters. */
export const toChapterEntries = (
  manga: MangaQueueAdd,
  chapters: readonly PickerChapter[]
): PickerEntry[] =>
  chapters.map((chapter) => {
    const item = createChapterQueueItem({
      malId: manga.malId,
      chapterId: chapter.id,
      number: chapter.number,
      title: manga.title,
      language: chapter.language,
      artworkUrl: manga.artworkUrl,
      mangaType: manga.mangaType,
      volume: chapter.volume,
    })
    return {
      key: item.resourceId,
      label: clientText('CH {number}', { number: chapter.number }),
      title:
        chapter.title ??
        clientText('Chapter {number}', { number: chapter.number }),
      item,
    }
  })
