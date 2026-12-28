/**
 * Producer titles split into anime-company names and manga-magazine names.
 *
 * @module domains/search/repositories/search-producers/titles
 * @remarks
 * The `producer` id space merges two MAL catalogs: anime companies and manga
 * magazines that happen to share a numeric id (`1` = Studio Pierrot + Big
 * Comic Original, `11` = Madhouse + LaLa, `569` = MAPPA + Comic Unreal), so
 * one row can carry two `Default` titles. A title is a **magazine** name iff
 * it is the `manga.serialization` of a manga linked to that producer through
 * `manga_producer`; this leaves exactly one company `Default` title for all
 * but 3 of the 1187 merged ids. Both fragments are reusable by any producer
 * query that must not mix anime and manga entities.
 */
import { DEFAULT_PRODUCER_TITLE_TYPE } from '@producer/constants'
import { sql, type SQL } from 'drizzle-orm'

/**
 * Whether the `producer_title` row aliased `title` is a magazine name: the
 * `serialization` of a manga linked to its producer. A scalar subquery stays
 * a probe per title; an `EXISTS` was hashed over the whole `manga` table on
 * every query.
 *
 * @param title - Alias of a `producer_title` row (a fixed identifier)
 */
export const isMagazineTitleSql = (title: SQL): SQL => sql`COALESCE((
  SELECT TRUE FROM manga_producer mp JOIN manga m ON m.mal_id = mp.manga_id
  WHERE mp.producer_id = ${title}.producer_id
    AND m.serialization = ${title}.title LIMIT 1), FALSE)`

/**
 * Every producer title with `is_magazine` (equals the serialization of a
 * linked manga) and `has_magazine` (some title of the producer is one),
 * optionally only for the producers of `scope` (an `IN`-ready subquery):
 * classification is per producer, so scoping never changes a result, and it
 * skips the per-title serialization lookups of every other producer.
 */
type TitleScope = (column: SQL) => SQL

const within = (scope?: SQL): TitleScope | undefined =>
  scope && ((column) => sql`${column} IN ${scope}`)

/**
 * A title a named magazine does not add: its own name again, which its row
 * already gives, or one another magazine now owns.
 */
const skippedTitleSql = sql`EXISTS (
  SELECT 1 FROM magazine own
  WHERE own.mal_id = ct.producer_id AND (own.name = ct.title
    OR EXISTS (SELECT 1 FROM magazine other WHERE other.name = ct.title
      AND other.mal_id <> own.mal_id)))`

const classifiedTitlesSql = (scope?: TitleScope): SQL => {
  const isMagazine = isMagazineTitleSql(sql.raw('t'))
  const scopeFilter = scope
    ? sql`WHERE ${scope(sql.raw('t.producer_id'))}`
    : sql``
  return sql`
  SELECT c.*, bool_or(c.is_magazine) OVER (PARTITION BY c.producer_id)
    AS has_magazine
  FROM (SELECT t.producer_id, t.id, t.type, t.title,
    ${isMagazine} AS is_magazine
    FROM producer_title t
    ${scopeFilter}) c`
}

/**
 * `producer_id, id, type, title` of the titles naming an anime company.
 *
 * @param scope - Optional `IN`-ready subquery of the producers to classify
 */
export const animeCompanyTitlesSql = (scope?: SQL): SQL => sql`
  SELECT producer_id, id, type, title FROM (${classifiedTitlesSql(within(scope))}) ct
  WHERE NOT ct.is_magazine`

const magazineNamesSql = (scope?: TitleScope): SQL => {
  const scopeFilter = scope ? sql`WHERE ${scope(sql.raw('mg.mal_id'))}` : sql``
  return sql`
  SELECT producer_id, id, type, title FROM (${classifiedTitlesSql(scope)}) ct
  WHERE (ct.is_magazine OR NOT ct.has_magazine) AND NOT ${skippedTitleSql}
  UNION ALL
  SELECT mg.mal_id, 0, ${DEFAULT_PRODUCER_TITLE_TYPE}, mg.name
  FROM magazine mg ${scopeFilter}`
}

/**
 * The titles that name a magazine. Its own `magazine` row comes first (id 0, a
 * `Default` title), so it wins everywhere; without one the titles decide.
 */
export const magazineTitlesSql = (scope?: SQL): SQL =>
  magazineNamesSql(within(scope))

/**
 * {@link magazineTitlesSql} for the few ids a search matched: an array keeps
 * the planner on the indexes instead of hashing every manga.
 */
export const magazineTitlesAmongSql = (ids: SQL): SQL =>
  magazineNamesSql((column) => sql`${column} = ANY(ARRAY(${ids}))`)
