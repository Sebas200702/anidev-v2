/**
 * The next chapter of a manga that has no source in the language being read.
 *
 * @module domains/user/repositories/continue/next-missing
 * @remarks
 * SQL twin of `findMissing` (`@manga/services/manga-chapters`), one value per
 * row so the list needs no query per title: the catalog says which chapters
 * exist; without one, a gap of whole numbers before the next readable chapter
 * does. A chapter uploaded in parts (`12.1`) is not missing.
 */
import { mangaChapter, mangaChapterSource } from '@db/schemas/manga-chapter'
import { mangaChapterInfo } from '@db/schemas/manga-chapter-info'
import { type SQL, type SQLWrapper, sql } from 'drizzle-orm'

/** A longer jump is a misnumbered upload, not missing chapters. */
const MAX_INFERRED_GAP = 20

interface ReadChapter {
  mangaId: SQLWrapper
  language: SQLWrapper
  number: SQLWrapper
  /** Number of the next readable chapter in that language. */
  nextNumber: SQLWrapper
}

/** First chapter after `number` the language has no source for, or null. */
export const nextMissingNumber = ({
  mangaId,
  language,
  number,
  nextNumber,
}: ReadChapter): SQL<number | null> => sql<number | null>`(
  CASE
    WHEN EXISTS (
      SELECT 1 FROM ${mangaChapterInfo} info WHERE info.manga_id = ${mangaId}
    ) THEN (
      SELECT min(info.number)
      FROM ${mangaChapterInfo} info
      WHERE info.manga_id = ${mangaId}
        AND info.number > ${number}
        AND NOT EXISTS (
          SELECT 1 FROM ${mangaChapter} own
          WHERE own.manga_id = ${mangaId}
            AND own.language = ${language}
            AND (own.number = info.number OR floor(own.number) = info.number)
            AND EXISTS (
              SELECT 1 FROM ${mangaChapterSource} source
              WHERE source.chapter_id = own.id
            )
        )
    )
    WHEN floor(${nextNumber}) - floor(${number}) - 1
      BETWEEN 1 AND ${sql.raw(String(MAX_INFERRED_GAP))}
    THEN floor(${number}) + 1
  END
)::float8`
