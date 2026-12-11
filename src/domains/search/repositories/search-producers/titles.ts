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
import { sql, type SQL } from 'drizzle-orm'

/**
 * Whether the `producer_title` row aliased `title` is a magazine name: the
 * `serialization` of a manga linked to its producer.
 *
 * @param title - Alias of a `producer_title` row (a fixed identifier)
 */
export const isMagazineTitleSql = (title: SQL): SQL => sql`EXISTS (
  SELECT 1 FROM manga_producer mp JOIN manga m ON m.mal_id = mp.manga_id
  WHERE mp.producer_id = ${title}.producer_id
    AND m.serialization = ${title}.title)`

/**
 * Every producer title with `is_magazine` (equals the serialization of a
 * linked manga) and `has_magazine` (some title of the producer is one),
 * optionally only for the producers of `scope` (an `IN`-ready subquery):
 * classification is per producer, so scoping never changes a result, and it
 * skips the per-title serialization lookups of every other producer.
 */
const classifiedTitlesSql = (scope?: SQL): SQL => {
  const isMagazine = isMagazineTitleSql(sql.raw('t'))
  const scopeFilter = scope ? sql`WHERE t.producer_id IN ${scope}` : sql``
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
  SELECT producer_id, id, type, title FROM (${classifiedTitlesSql(scope)}) ct
  WHERE NOT ct.is_magazine`

/**
 * `producer_id, id, type, title` of the titles naming a manga magazine.
 *
 * @remarks A producer none of whose titles is a serialization (a manga-only
 * publisher, or a magazine MAL never names in `serialization`) has every
 * title counted, so it stays findable by its own name.
 *
 * @param scope - Optional `IN`-ready subquery of the producers to classify
 */
export const magazineTitlesSql = (scope?: SQL): SQL => sql`
  SELECT producer_id, id, type, title FROM (${classifiedTitlesSql(scope)}) ct
  WHERE ct.is_magazine OR NOT ct.has_magazine`
