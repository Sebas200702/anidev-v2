/**
 * Loads the TV page of a manga.
 *
 * @module domains/tv/services/tv-manga/service
 */
import { mangaChaptersService } from '@manga/services/manga-chapters'
import { mangaFullService } from '@manga/services/manga-full'
import type { MangaFullDetails } from '@manga/types'

/** Chapters drawn at once: a long work is split in ranges. */
export const TV_CHAPTERS_PAGE = 40

export interface TvChapter {
  /** `12`, or `n12` for one the catalog knows and no source has yet. */
  id: string
  number: number
  title: string | null
  /** Cover of its volume, or of the work. */
  thumbnailUrl?: string
}

export type TvMangaResult =
  | { kind: 'not-found' }
  | {
      kind: 'ok'
      manga: MangaFullDetails
      /** Chapters of the range, in reading order. */
      chapters: TvChapter[]
      total: number
      first: TvChapter | undefined
      page: number
      pageCount: number
    }

const isMangaMissing = (error: unknown): boolean =>
  (error as { code?: string } | null)?.code === 'MANGA_NOT_FOUND'

const loadChapters = async (
  malId: number,
  language?: string
): Promise<TvChapter[]> => {
  const { chapters, missing = [] } = await mangaChaptersService.list(
    malId,
    language
  )
  const known = chapters.length
    ? [...chapters, ...missing]
    : await mangaChaptersService.listCatalog(malId)
  return known
    .map(({ id, number, title, thumbnailUrl }) => ({
      id: String(id),
      number,
      title,
      thumbnailUrl,
    }))
    .toSorted((a, b) => a.number - b.number)
}

export const tvMangaService = {
  /**
   * The work and one range of its chapters, from the first one on.
   *
   * @param malId - MAL id of the work
   * @param page - Range of chapters, from 1; past the end gives the last one
   * @param language - Language the viewer reads in
   * @throws {InfraError} When the catalog cannot be read
   */
  async getManga(
    malId: number,
    page = 1,
    language?: string
  ): Promise<TvMangaResult> {
    try {
      const [full, all] = await Promise.all([
        mangaFullService.getMangaFullByMalId(malId),
        loadChapters(malId, language),
      ])
      const pageCount = Math.max(1, Math.ceil(all.length / TV_CHAPTERS_PAGE))
      const current = Math.min(page, pageCount)
      const start = (current - 1) * TV_CHAPTERS_PAGE
      return {
        kind: 'ok',
        manga: full.value,
        chapters: all.slice(start, start + TV_CHAPTERS_PAGE),
        total: all.length,
        // A work may start with a prologue numbered 0.
        first: all[0],
        page: current,
        pageCount,
      }
    } catch (error) {
      if (isMangaMissing(error)) return { kind: 'not-found' }
      throw error
    }
  },
}
