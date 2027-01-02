/**
 * Chapter seed a manga page embeds in its dock (`data-upcoming`).
 *
 * @module domains/player/utils/next-chapter/seed
 * @remarks
 * The chapter route already loads the chapter list, so it hands the chapters
 * after the current one to the client as a compact JSON list. The static
 * first paint of the queue and the enqueue hook read it before the reader
 * session has fetched `/api/manga`, so "Up next" never waits on that fetch.
 * Parsing is defensive: the attribute is markup.
 */
import type { MangaChapterInfo } from '@player/manga-sources'
import type { MangaItem, MediaItem } from '@player/types'
import { pickNextChaptersToEnqueue } from './util'

/** One chapter of the seed: id, number and volume, in the current language. */
export interface ChapterSeedEntry {
  c: string
  n: number
  v?: number | null
}

/** The chapter of `item` as the rule expects it in the list. */
const toInfo = (
  chapterId: string,
  number: number,
  language: string,
  volume?: number | null
): MangaChapterInfo => ({
  chapterId,
  number,
  language,
  title: null,
  pageCount: null,
  volume,
})

const toVolume = (value: unknown): number | null | undefined =>
  value === null || typeof value === 'number' ? value : undefined

/** Chapters of the page, in reading order, after `current`. */
export const buildChapterSeed = (
  current: MediaItem,
  chapters: readonly MangaChapterInfo[]
): ChapterSeedEntry[] => {
  const picked = pickNextChaptersToEnqueue({
    current,
    chapters,
    queuedResourceIds: [],
  })
  const listed = new Map(chapters.map((entry) => [entry.chapterId, entry]))
  return picked.map((item) => ({
    c: item.payload.chapterId,
    n: listed.get(item.payload.chapterId)?.number ?? 0,
    v: listed.get(item.payload.chapterId)?.volume,
  }))
}

/** JSON for `data-upcoming`; `undefined` when nothing follows. */
export const serializeChapterSeed = (
  entries: readonly ChapterSeedEntry[]
): string | undefined =>
  entries.length > 0 ? JSON.stringify(entries) : undefined

/**
 * Reads `data-upcoming` of a manga dock as a chapter list that starts with
 * the dock's own chapter; malformed entries are dropped, other kinds give `[]`.
 */
export const readChapterSeed = (
  dataset: DOMStringMap | undefined,
  dockItem: MediaItem | null | undefined
): MangaChapterInfo[] => {
  if (dockItem?.kind !== 'manga' || !dataset?.upcoming) return []
  const { chapterId, language } = dockItem.payload
  const own = Number(dockItem.subtitle?.replace(/^Ch\.\s*/, ''))
  try {
    const parsed: unknown = JSON.parse(dataset.upcoming)
    if (!Array.isArray(parsed)) return []
    const entries = parsed.flatMap((entry) =>
      typeof entry?.c === 'string' && Number.isFinite(entry.n)
        ? [toInfo(entry.c, entry.n, language, toVolume(entry.v))]
        : []
    )
    const first = Number.isFinite(own) ? own : (entries[0]?.number ?? 1) - 1
    return [toInfo(chapterId, first, language), ...entries]
  } catch {
    return []
  }
}

/** Items the seed of the dock's chapter queues, in order. */
export const getSeedItems = (
  dataset: DOMStringMap | undefined,
  dockItem: MediaItem | null | undefined
): MangaItem[] =>
  pickNextChaptersToEnqueue({
    current: dockItem ?? undefined,
    chapters: readChapterSeed(dataset, dockItem),
    queuedResourceIds: [],
  })
