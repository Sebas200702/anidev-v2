/**
 * Data access for the readable chapters of a printed work.
 *
 * @module domains/manga/repositories/manga-chapter/repository
 */
import { db } from '@db/client'
import { mangaChapter, mangaChapterSource } from '@db/schemas/manga-chapter'
import { wrapDb } from '@shared/errors/db-errors'
import { and, asc, count, desc, eq } from 'drizzle-orm'
import { findByNumber } from './find-by-number'
import { findNext } from './find-next'
import type {
  MangaChapterSourceRow,
  MangaChapterSources,
  MangaLanguageCount,
} from './types'

/** Repository for chapters and their providers (`manga_chapter*`). */
export const mangaChapterRepository = {
  /**
   * Counts stored chapters per language.
   *
   * @param mangaId - MyAnimeList id of the work
   * @returns One entry per language, most chapters first; `[]` when none
   * @throws {InfraError} On database failure
   */
  async getLanguageSummary(mangaId: number): Promise<MangaLanguageCount[]> {
    return wrapDb('[GET_MANGA_CHAPTER_LANGUAGES]', { mangaId }, async () => {
      return await db
        .select({ language: mangaChapter.language, count: count() })
        .from(mangaChapter)
        .where(eq(mangaChapter.mangaId, mangaId))
        .groupBy(mangaChapter.language)
        .orderBy(desc(count()), asc(mangaChapter.language))
    })
  },

  /**
   * Loads the chapters of one language with one row per provider.
   *
   * @param mangaId - MyAnimeList id of the work
   * @param language - Canonical BCP-47 language
   * @returns Rows by chapter number descending, then provider priority
   * @throws {InfraError} On database failure
   */
  async getChapters(
    mangaId: number,
    language: string
  ): Promise<MangaChapterSourceRow[]> {
    return wrapDb('[GET_MANGA_CHAPTERS]', { mangaId, language }, async () => {
      return await db
        .select({
          id: mangaChapter.id,
          language: mangaChapter.language,
          number: mangaChapter.number,
          title: mangaChapter.title,
          provider: mangaChapterSource.provider,
          pageCount: mangaChapterSource.pageCount,
          priority: mangaChapterSource.priority,
        })
        .from(mangaChapter)
        .innerJoin(
          mangaChapterSource,
          eq(mangaChapterSource.chapterId, mangaChapter.id)
        )
        .where(
          and(
            eq(mangaChapter.mangaId, mangaId),
            eq(mangaChapter.language, language)
          )
        )
        .orderBy(
          desc(mangaChapter.number),
          asc(mangaChapterSource.priority),
          asc(mangaChapterSource.provider)
        )
    })
  },

  findByNumber,

  findNext,

  /**
   * Loads one chapter with the providers able to serve it.
   *
   * @param mangaId - MyAnimeList id the chapter must belong to
   * @param chapterId - `manga_chapter.id`
   * @returns The chapter and its providers by priority; `undefined` when the
   * chapter does not exist or belongs to another work
   * @throws {InfraError} On database failure
   */
  async getChapterSources(
    mangaId: number,
    chapterId: number
  ): Promise<MangaChapterSources | undefined> {
    return wrapDb(
      '[GET_MANGA_CHAPTER_SOURCES]',
      { mangaId, chapterId },
      async () => {
        const rows = await db
          .select({
            id: mangaChapter.id,
            language: mangaChapter.language,
            number: mangaChapter.number,
            provider: mangaChapterSource.provider,
            ref: mangaChapterSource.ref,
            priority: mangaChapterSource.priority,
          })
          .from(mangaChapter)
          .innerJoin(
            mangaChapterSource,
            eq(mangaChapterSource.chapterId, mangaChapter.id)
          )
          .where(
            and(
              eq(mangaChapter.id, chapterId),
              eq(mangaChapter.mangaId, mangaId)
            )
          )
          .orderBy(
            asc(mangaChapterSource.priority),
            asc(mangaChapterSource.provider)
          )
        const [first] = rows
        if (!first) return undefined
        return {
          id: first.id,
          language: first.language,
          number: first.number,
          sources: rows.map(({ provider, ref, priority }) => ({
            provider,
            ref,
            priority,
          })),
        }
      }
    )
  },
}
