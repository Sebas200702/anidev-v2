/**
 * Loads the episodes or chapters the picker offers.
 *
 * @module domains/player/components/QueueAddPicker/use-picker-entries
 */
import type {
  AnimeQueueAdd,
  MangaQueueAdd,
} from '@components/queue-add-button/request'
import {
  fetchAnimeEpisodes,
  fetchMangaChapters,
  type PickerEntry,
  toChapterEntries,
  toEpisodeEntries,
} from '@player/utils/queue-add'
import { useEffect, useState } from 'react'
import type { PickerStatus } from './types'

/** What the picker knows about the list. */
export interface PickerList {
  status: PickerStatus
  entries: PickerEntry[]
  /** Episodes or chapters the series has (may exceed `entries`). */
  total: number
}

const load = async (
  request: AnimeQueueAdd | MangaQueueAdd
): Promise<Omit<PickerList, 'status'> | undefined> => {
  if (request.kind === 'anime') {
    const result = await fetchAnimeEpisodes(request.malId)
    return (
      result && {
        entries: toEpisodeEntries(request, result.episodes),
        total: Math.max(result.total, result.episodes.length),
      }
    )
  }
  const chapters = await fetchMangaChapters(request.malId, request.language)
  if (!chapters) return undefined
  const entries = toChapterEntries(request, chapters)
  return { entries, total: entries.length }
}

/** Reads the list of `request` once; a newer request discards an older one. */
export const usePickerEntries = (
  request: AnimeQueueAdd | MangaQueueAdd
): PickerList => {
  const [list, setList] = useState<PickerList>({
    status: 'loading',
    entries: [],
    total: 0,
  })
  useEffect(() => {
    let isCurrent = true
    setList({ status: 'loading', entries: [], total: 0 })
    load(request)
      .catch(() => undefined)
      .then((result) => {
        if (!isCurrent) return
        setList(
          result
            ? { status: 'ready', ...result }
            : { status: 'error', entries: [], total: 0 }
        )
      })
      .catch(() => undefined)
    return () => {
      isCurrent = false
    }
  }, [request])
  return list
}
