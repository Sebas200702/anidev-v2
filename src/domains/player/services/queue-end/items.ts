/**
 * The queue items an answer of the similar and next endpoints stands for.
 *
 * @module domains/player/services/queue-end/items
 */
import type { MediaItem } from '@player/types'
import { createMusicItem } from '@player/utils/music-item'
import {
  createChapterQueueItem,
  createEpisodeQueueItem,
} from '@player/utils/queue-add'

interface Title {
  malId: number
  title: string
  artworkUrl?: string
  episodeTitle?: string
  episodeImageUrl?: string
}

/** A chapter known only by its number: the reader finds the source on open. */
const FIRST_CHAPTER_ID = 'n1'
const FALLBACK_LANGUAGE = 'en'

/** Where a title of this kind starts: episode 1 or chapter 1. */
const firstOf = (kind: 'episode' | 'manga', row: Title, language: string) =>
  kind === 'manga'
    ? createChapterQueueItem({
        malId: Number(row.malId),
        chapterId: FIRST_CHAPTER_ID,
        number: 1,
        title: String(row.title),
        language,
        artworkUrl: row.artworkUrl,
        volume: 1,
      })
    : createEpisodeQueueItem({
        malId: Number(row.malId),
        number: 1,
        title: row.episodeTitle,
        animeTitle: String(row.title),
        artworkUrl: row.episodeImageUrl || row.artworkUrl,
      })

/** The items a "similar" answer stands for. */
export const toSimilarItems = (item: MediaItem, body: unknown): MediaItem[] => {
  const rows =
    (body as { data?: { items?: Record<string, unknown>[] } } | undefined)?.data
      ?.items ?? []
  if (item.kind === 'music')
    return rows.flatMap(({ musicId, title }) => {
      const queued = createMusicItem({
        audioUrl: `/media/music/${musicId}/audio`,
        title: String(title),
      })
      return queued ? [queued] : []
    })
  const kind = item.kind === 'manga' ? 'manga' : 'episode'
  const language =
    item.kind === 'manga' ? item.payload.language : FALLBACK_LANGUAGE
  return rows
    .slice(0, 1)
    .map((row) => firstOf(kind, row as unknown as Title, language))
}

/** The first episode or chapter of the sequel a "next" answer names. */
export const toNextItems = (item: MediaItem, body: unknown): MediaItem[] => {
  const row = (body as { data?: { item?: Title | null } } | undefined)?.data
    ?.item
  if (!row || (item.kind !== 'episode' && item.kind !== 'manga')) return []
  const language =
    item.kind === 'manga' ? item.payload.language : FALLBACK_LANGUAGE
  return [firstOf(item.kind, row, language)]
}

/** The sequel a "next" answer names, ready to be announced. */
export const toNextNotice = (
  item: MediaItem,
  body: unknown
):
  | { kind: 'episode' | 'manga'; title: string; items: MediaItem[] }
  | undefined => {
  const items = toNextItems(item, body)
  const row = (body as { data?: { item?: Title | null } } | undefined)?.data
    ?.item
  if (
    !row ||
    items.length === 0 ||
    (item.kind !== 'episode' && item.kind !== 'manga')
  )
    return undefined
  return { kind: item.kind, title: String(row.title), items }
}
