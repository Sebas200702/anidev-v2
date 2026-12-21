/**
 * Batched enrichment queries of the anime and printed-media cards.
 *
 * @module domains/search/repositories/search-enrichment/sql-catalog
 * @remarks Every value is a bound parameter; each query reads one whole page.
 */
import { DEFAULT_PRODUCER_TITLE_TYPE } from '@producer/constants'
import { isMagazineTitleSql } from '@search/repositories/search-producers'
import { inArray, sql, type SQL } from 'drizzle-orm'

/**
 * English title, season, episodes, rank and main studio of each anime.
 *
 * @remarks
 * **Studio rule:** the `studio` credit with the lowest producer id, named by
 * its company `Default` title. MAL anime companies and MAL magazines share
 * numeric ids, so a merged `producer` row can carry two `Default` titles
 * (`11` = `Madhouse` + `LaLa`); titles that are the serialization of a linked
 * manga are magazine names and are skipped ({@link isMagazineTitleSql}).
 */
export const animeEnrichmentSql = (ids: number[]): SQL => {
  const malIds = inArray(sql`a.mal_id`, ids)
  const magazineTitle = isMagazineTitleSql(sql.raw('t'))
  return sql`
  SELECT a.mal_id AS "malId", a.title_english AS "titleEnglish",
    a.title_japanese AS "titleJapanese",
    a.season, a.episodes, a.rank,
    (SELECT t.title FROM anime_producer ap
      JOIN producer_title t ON t.producer_id = ap.producer_id
      WHERE ap.anime_id = a.mal_id AND ap.role = 'studio'
        AND NOT ${magazineTitle}
      ORDER BY ap.producer_id, (t.type <> ${DEFAULT_PRODUCER_TITLE_TYPE}), t.id
      LIMIT 1) AS studio
  FROM anime a
  WHERE ${malIds}`
}

/** English title, volumes and magazine of each printed-media work. */
export const mangaEnrichmentSql = (ids: number[]): SQL => {
  const malIds = inArray(sql`m.mal_id`, ids)
  return sql`
  SELECT m.mal_id AS "malId", m.title_english AS "titleEnglish",
    m.title_japanese AS "titleJapanese",
    m.volumes, m.serialization
  FROM manga m
  WHERE ${malIds}`
}
