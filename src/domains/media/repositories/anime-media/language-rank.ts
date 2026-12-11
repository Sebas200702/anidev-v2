/**
 * @module domains/media/repositories/anime-media/language-rank
 * @remarks SQL helper that ranks anime media rows by artwork language.
 */
import { animeMedia } from '@db/schemas/anime-media'
import { MEDIA_LANGUAGE_PREFERENCE } from '@media/constants'
import { sql, type SQL } from 'drizzle-orm'

/**
 * Builds a `CASE` expression ranking `anime_media.language` by
 * {@link MEDIA_LANGUAGE_PREFERENCE}: preferred languages get their list index,
 * anything else (including `NULL`) gets the list length.
 *
 * @returns SQL expression usable inside `orderBy(asc(...))`
 * @example
 * ```typescript
 * db.select().from(animeMedia).orderBy(asc(animeMedia.priority), asc(languageRank()))
 * ```
 */
export const languageRank = (): SQL => {
  const branches = MEDIA_LANGUAGE_PREFERENCE.map(
    (code, index) => sql`when ${animeMedia.language} = ${code} then ${index}`
  )
  return sql`(case ${sql.join(branches, sql` `)} else ${MEDIA_LANGUAGE_PREFERENCE.length} end)`
}
