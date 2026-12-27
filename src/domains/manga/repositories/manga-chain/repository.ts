/**
 * Data access for the sequel / prequel chain around a manga.
 *
 * @module domains/manga/repositories/manga-chain/repository
 */
import { db } from '@db/client'
import { wrapDb } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import type {
  MangaChainLink,
  MangaChainNode,
} from '@manga/types/manga-chain-repository-types'

/**
 * Ids reachable from `malId` through `Sequel` / `Prequel` rows, either way.
 *
 * @remarks The `LATERAL` step probes one index per direction for each new id,
 *   instead of building every link of the catalog first. `UNION` ends cycles.
 */
const chainIds = (malId: number) => sql`
  WITH RECURSIVE chain(id) AS (
    SELECT ${malId}::int
    UNION
    SELECT n.id FROM chain c
    CROSS JOIN LATERAL (
      SELECT related_manga_id AS id FROM manga_relation
      WHERE manga_id = c.id AND relation_type IN ('Sequel', 'Prequel')
      UNION ALL
      SELECT manga_id FROM manga_relation
      WHERE related_manga_id = c.id AND relation_type IN ('Sequel', 'Prequel')
    ) n
  )`

/** The chain ids as an array, so the outer query reads them by index. */
const inChain = sql`ANY(ARRAY(SELECT id FROM chain))`

/**
 * Repository of the titles linked to a manga as sequels and prequels.
 *
 * @remarks
 * **Tables:** `manga_relation`, `manga`, `anime`. Some rows hold an anime id;
 * each node carries the same-id anime titles so `mappers/reading-order` can
 * drop them.
 */
export const mangaChainRepository = {
  /**
   * @param malId - MyAnimeList id of the manga
   * @returns Every node and link of its chain
   * @throws {InfraError} (`[GET_MANGA_CHAIN]`)
   */
  async getChain(
    malId: number
  ): Promise<{ nodes: MangaChainNode[]; links: MangaChainLink[] }> {
    return wrapDb('[GET_MANGA_CHAIN]', { malId }, async () => {
      const [nodes, links] = await Promise.all([
        db.execute<MangaChainNode & Record<string, unknown>>(sql`
          ${chainIds(malId)}
          SELECT m.mal_id AS "malId", m.title, m.title_english AS "titleEnglish",
            m.title_japanese AS "titleJapanese", m.type, m.year, m.volumes,
            m.published_from::text AS "publishedFrom", m.is_adult AS "isAdult",
            a.title AS "animeTitle", a.title_english AS "animeTitleEnglish"
          FROM manga m
          LEFT JOIN LATERAL (
            SELECT title, title_english FROM anime
            WHERE anime.mal_id = m.mal_id
          ) a ON true
          WHERE m.mal_id = ${inChain}
        `),
        db.execute<MangaChainLink & Record<string, unknown>>(sql`
          ${chainIds(malId)}
          SELECT r.manga_id AS "mangaId", r.related_manga_id AS "relatedId"
          FROM manga_relation r
          WHERE r.relation_type IN ('Sequel', 'Prequel')
            AND r.manga_id = ${inChain}
        `),
      ])
      return { nodes: nodes.rows, links: links.rows }
    })
  },
}
