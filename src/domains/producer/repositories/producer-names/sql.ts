/**
 * SQL fragments that tell a magazine name from an anime company name.
 *
 * @module domains/producer/repositories/producer-names/sql
 * @remarks
 * MAL reuses one numeric id for an anime company and a manga magazine, so a
 * `producer` row can carry both names (`2` = Kyoto Animation + Young Animal,
 * `1209` = Studio A-CAT + Shounen Jump+) and both are `Default` titles. The
 * only link between a name and its role is the manga side: a title is a
 * **magazine** name iff it equals the `serialization` of a manga linked to
 * the producer (see `search-producers/titles`). Every other title names the
 * anime company.
 */
import { isMagazineTitleSql } from '@search/repositories/search-producers/titles'
import { sql, type SQL } from 'drizzle-orm'

/**
 * Whether the `producer_title` aliased `title` names a magazine, or the
 * producer has no magazine name at all (a manga-only publisher, whose every
 * title is then its own).
 *
 * @param title - Alias of a `producer_title` row (a fixed identifier)
 */
export const isMagazineNameSql = (title: SQL): SQL => sql`(
  ${isMagazineTitleSql(title)} OR NOT EXISTS (
    SELECT 1 FROM producer_title other
    WHERE other.producer_id = ${title}.producer_id
      AND ${isMagazineTitleSql(sql.raw('other'))}))`

/**
 * Whether the `producer_title` aliased `title` names an anime company.
 *
 * @param title - Alias of a `producer_title` row (a fixed identifier)
 */
export const isCompanyNameSql = (title: SQL): SQL =>
  sql`NOT ${isMagazineTitleSql(title)}`
