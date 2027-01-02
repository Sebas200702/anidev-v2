/**
 * Continue list queries for manga.
 *
 * @module domains/user/repositories/continue/manga
 */
import { db } from '@db/client'
import { manga } from '@db/schemas/manga'
import { mangaChapter, mangaChapterSource } from '@db/schemas/manga-chapter'
import { mangaProgress } from '@db/schemas/manga-progress'
import { and, asc, desc, eq, exists, gt, isNotNull, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { wrapDb } from '@shared/errors/db-errors'
import type { ContinueMangaRow } from '@user/types/continue-repository-types'
import { FINISHED_PERCENT } from './constants'
import { notDismissed } from './dismissal'
import { nextMissingNumber } from './next-missing'

export async function findManga(
  userId: string,
  limit: number,
  includeAdult = false
): Promise<ContinueMangaRow[]> {
  return wrapDb('[CONTINUE_MANGA]', { userId }, async () => {
    const finished = sql<boolean>`(${mangaProgress.pageCount} > 0 AND (${mangaProgress.page} + 1) * 100 >= ${mangaProgress.pageCount} * ${sql.raw(String(FINISHED_PERCENT))})`
    const currentId = sql<number>`(CASE WHEN ${mangaProgress.chapterId} ~ '^[1-9][0-9]{0,8}$' THEN ${mangaProgress.chapterId}::int END)`
    const current = alias(mangaChapter, 'current_chapter')
    const candidate = alias(mangaChapter, 'candidate_chapter')
    const next = alias(mangaChapter, 'next_chapter')
    const read = alias(mangaChapter, 'read_chapter')
    const nextId = db
      .select({ id: candidate.id })
      .from(candidate)
      .innerJoin(current, eq(current.id, currentId))
      .where(
        and(
          eq(candidate.mangaId, mangaProgress.mangaId),
          eq(current.mangaId, mangaProgress.mangaId),
          eq(candidate.language, current.language),
          gt(candidate.number, current.number),
          exists(
            db
              .select({ id: mangaChapterSource.chapterId })
              .from(mangaChapterSource)
              .where(eq(mangaChapterSource.chapterId, candidate.id))
          )
        )
      )
      .orderBy(asc(candidate.number))
      .limit(1)
    const missing = sql<
      number | null
    >`CASE WHEN ${finished} THEN ${nextMissingNumber({
      mangaId: read.mangaId,
      language: read.language,
      number: read.number,
      nextNumber: next.number,
    })} END`
    return await db
      .select({
        mangaId: mangaProgress.mangaId,
        title: manga.title,
        titleEnglish: manga.titleEnglish,
        titleJapanese: manga.titleJapanese,
        source: mangaProgress.source,
        chapterId: mangaProgress.chapterId,
        chapterNumber: mangaProgress.chapterNumber,
        page: mangaProgress.page,
        pageCount: mangaProgress.pageCount,
        finished,
        nextChapterId: next.id,
        nextChapterNumber: sql<number | null>`${next.number}::float8`,
        nextMissingNumber: missing,
        updatedAt: mangaProgress.updatedAt,
      })
      .from(mangaProgress)
      .innerJoin(manga, eq(manga.malId, mangaProgress.mangaId))
      .leftJoin(next, eq(next.id, sql`(${nextId})`))
      .leftJoin(
        read,
        and(eq(read.id, currentId), eq(read.mangaId, mangaProgress.mangaId))
      )
      .where(
        and(
          eq(mangaProgress.userId, userId),
          includeAdult ? undefined : eq(manga.isAdult, false),
          or(sql`NOT ${finished}`, isNotNull(next.id), isNotNull(missing)),
          notDismissed(
            userId,
            'manga',
            mangaProgress.mangaId,
            mangaProgress.updatedAt
          )
        )
      )
      .orderBy(desc(mangaProgress.updatedAt))
      .limit(limit)
  })
}
