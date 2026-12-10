/**
 * Filters of the character search: cast role and dub language.
 *
 * @module domains/people/repositories/character-search/filters
 * @remarks
 * Each filter is an `id IN (…)` over its own table, so Postgres can run it
 * as a hashed semi-join on a whole-table browse and as a lookup on a short
 * list of name hits. Every value is a bound parameter.
 */
import { alias, safeAnimeSql } from '@people/repositories/shared/sql'
import type { CharacterSearchFilters } from '@people/types'
import { sql, type SQL } from 'drizzle-orm'

const boundList = (values: readonly string[]): SQL =>
  sql.join(
    values.map((value) => sql`${value}`),
    sql`, `
  )

/** Has one of `roles` in a non-adult (or unrated) anime. */
const roleSql = (id: SQL, roles: readonly string[]): SQL =>
  sql`${id} IN (SELECT ac.character_id FROM anime_character ac
    JOIN anime a ON a.mal_id = ac.anime_id
    WHERE ac.role IN (${boundList(roles)}) AND ${safeAnimeSql(alias('a'))})`

/** Has a voice actor in one of `languages`. */
const languageSql = (id: SQL, languages: readonly string[]): SQL =>
  sql`${id} IN (SELECT cva.character_id FROM character_voice_actor cva
    WHERE cva.language IN (${boundList(languages)}))`

/**
 * `AND`-joined filters on a character id; `TRUE` when none is set.
 *
 * @param id - Character id expression (`character.mal_id`, `hits.id`, …)
 * @param filters - Optional `role` / `language` lists
 */
export const characterFiltersSql = (
  id: SQL,
  { role, language }: Pick<CharacterSearchFilters, 'role' | 'language'>
): SQL => {
  const parts: SQL[] = []
  if (role?.length) parts.push(roleSql(id, role))
  if (language?.length) parts.push(languageSql(id, language))
  return parts.length ? sql.join(parts, sql` AND `) : sql`TRUE`
}
