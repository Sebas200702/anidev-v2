/**
 * @module domains/media/repositories/anime-media/language-rank
 * @remarks Builds the SQL ordering that prefers English artwork.
 */
import { animeMedia } from '@db/schemas/anime-media'
import { MEDIA_LANGUAGE_PREFERENCE } from '@media/constants'
import { asc, sql } from 'drizzle-orm'

/**
 * SQL rank of `anime_media.language`: index in
 * {@link MEDIA_LANGUAGE_PREFERENCE}, otherwise (or NULL) its length.
 *
 * @returns A `CASE ... END` expression, lower = preferred
 */
export const buildLanguageRank = () => {
  const branches = MEDIA_LANGUAGE_PREFERENCE.map((code, rank) => {
    const quotedCode = sql.raw(`'${code}'`)
    return sql`when ${animeMedia.language} = ${quotedCode} then ${sql.raw(String(rank))}`
  })
  const fallbackRank = sql.raw(String(MEDIA_LANGUAGE_PREFERENCE.length))
  const separator = sql` `
  return sql`case ${sql.join(branches, separator)} else ${fallbackRank} end`
}

/**
 * ORDER BY for anime media: `priority`, then language rank, then `id`.
 *
 * @returns Order-by expressions for `.orderBy(...)`
 */
export const animeMediaOrder = () => [
  asc(animeMedia.priority),
  asc(buildLanguageRank()),
  asc(animeMedia.id),
]
