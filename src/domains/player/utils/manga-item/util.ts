/**
 * Builds queue items and links for manga chapters.
 *
 * @module domains/player/utils/manga-item/util
 * @remarks
 * Used by the chapter route (server side), the chapter list launcher and the
 * reader's "next chapter". The item never carries page URLs.
 */
import { chapterCoverUrl } from '@manga/utils/manga-chapter-cover'
import type { MangaItem } from '@player/types'
import { MANGA_TRANSITION } from '@player/engines/manga/constants'

/** What a page knows about the chapter it launches. */
export interface MangaItemInput {
  malId: number
  chapterId: string
  chapterNumber: number
  language: string
  /** Manga title. */
  title: string
  /** Manga artwork, used only when `volume` is not known. */
  artworkUrl?: string
  /** Volume of the chapter (`null`: in none yet): its cover is the artwork. */
  volume?: number | null
  mangaType?: string
}

let counter = 0

const createUid = (): string =>
  globalThis.crypto?.randomUUID?.() ??
  `manga-${Date.now().toString(36)}-${(counter++).toString(36)}`

/** Source id of items served by `/api/manga`. */
export const API_SOURCE_ID = 'api'

/** Creates the queue item of one chapter in one language. */
export const createMangaItem = (input: MangaItemInput): MangaItem => ({
  uid: createUid(),
  kind: 'manga',
  resourceId: `manga:${input.chapterId}`,
  title: input.title,
  subtitle: `Ch. ${input.chapterNumber}`,
  artworkUrl:
    input.volume === undefined
      ? input.artworkUrl
      : chapterCoverUrl(input.malId, input.volume),
  transition: MANGA_TRANSITION,
  payload: {
    sourceId: API_SOURCE_ID,
    mangaId: String(input.malId),
    chapterId: input.chapterId,
    language: input.language,
    mangaType: input.mangaType,
  },
})

/** Reader route of a chapter. */
export const getChapterHref = (mangaId: string, chapterId: string): string =>
  `/manga/${mangaId}/chapter/${chapterId}`

/**
 * Page reached by moving `delta` pages from the stored `position`.
 *
 * @remarks
 * The store anchors a playing item's position to a wall clock; a chapter has
 * no clock, so callers pass the anchor itself and the result is clamped to
 * the chapter.
 */
export const stepMangaPage = (
  position: number,
  delta: number,
  total: number
): number =>
  Math.min(Math.max(0, total - 1), Math.max(0, Math.round(position) + delta))
