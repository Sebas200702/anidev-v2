/**
 * Credit metrics and filters of the person (staff) search.
 *
 * @module domains/people/repositories/person-search/filters
 * @remarks
 * Voice roles and anime staff credits drive both the `kind` filter and the
 * popularity order (`staff.favorites` is almost never populated). With a
 * query the name hits are few, so they are counted per row; a browse scans
 * every person, so they come from one `GROUP BY` over both credit tables
 * (`person_stats`, ~100 ms) instead of two probes per row (~1 s). Both count
 * rows: the card counts *distinct* characters / anime, which flips the kind
 * of a handful of borderline people (9 of ~71k). Every value is bound.
 */
import { staff } from '@db/schemas/staff'
import type { PersonSearchFilters } from '@people/types'
import { sql, type SQL } from 'drizzle-orm'

/** Voice-role and staff-credit counts of the current `staff` row. */
export type PersonMetrics = { voices: SQL; credits: SQL }

/** `person_stats(staff_id, voices, credits)` over both credit tables. */
export const personStatsCteSql = sql`person_stats AS (
  SELECT staff_id, sum(voices)::int AS voices, sum(credits)::int AS credits
  FROM (
    SELECT staff_id, 1 AS voices, 0 AS credits FROM character_voice_actor
    UNION ALL SELECT staff_id, 0, 1 FROM anime_staff
  ) credit_rows GROUP BY staff_id)`

/** Joins {@link personStatsCteSql} to `staff`. */
export const personStatsJoinSql = sql`LEFT JOIN person_stats
  ON person_stats.staff_id = ${staff.malId}`

/** Metrics read from the joined `person_stats` (browse). */
export const statsMetrics: PersonMetrics = {
  voices: sql`COALESCE(person_stats.voices, 0)`,
  credits: sql`COALESCE(person_stats.credits, 0)`,
}

/** Metrics counted per row (text search over a few name hits). */
export const rowMetrics: PersonMetrics = {
  voices: sql`(SELECT count(*) FROM character_voice_actor cva
    WHERE cva.staff_id = ${staff.malId})`,
  credits: sql`(SELECT count(*) FROM anime_staff ast
    WHERE ast.staff_id = ${staff.malId})`,
}

/** Credits of every kind: the popularity proxy. */
export const popularitySql = ({ voices, credits }: PersonMetrics): SQL =>
  sql`(${voices} + ${credits})`

/** Voices at least one character and at least as many as staff credits. */
const voiceActorSql = ({ voices, credits }: PersonMetrics): SQL =>
  sql`(${voices} > 0 AND ${voices} >= ${credits})`

const languageSql = (languages: readonly string[]): SQL =>
  sql`${staff.malId} IN (SELECT cva.staff_id FROM character_voice_actor cva
    WHERE cva.language IN (${sql.join(
      languages.map((language) => sql`${language}`),
      sql`, `
    )}))`

/** Birth year (`date_of_birth`, else the `YYYY…` of `birthday`) in the decade. */
const decadeSql = (decade: number): SQL =>
  sql`COALESCE(
    EXTRACT(YEAR FROM ${staff.dateOfBirth} AT TIME ZONE 'UTC')::int,
    substring(${staff.birthday} FROM '^([0-9]{4})')::int
  ) BETWEEN ${decade} AND ${decade + 9}`

/**
 * `AND`-joined `kind` / `language` / `decade` filters; `TRUE` when none.
 *
 * @param filters - Optional filters of the search
 * @param metrics - Per-row or aggregated credit counts
 */
export const personFiltersSql = (
  { kind, language, decade }: PersonSearchFilters,
  metrics: PersonMetrics
): SQL => {
  const parts: SQL[] = []
  if (kind === 'voice-actor') parts.push(voiceActorSql(metrics))
  if (kind === 'staff') parts.push(sql`NOT ${voiceActorSql(metrics)}`)
  if (language?.length) parts.push(languageSql(language))
  if (decade != null) parts.push(decadeSql(decade))
  return parts.length ? sql.join(parts, sql` AND `) : sql`TRUE`
}
