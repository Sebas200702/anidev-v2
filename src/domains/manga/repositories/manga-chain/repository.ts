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

/** Ids reachable from `malId` through `Sequel` / `Prequel` rows, either way. */
const chainIds = (malId: number) => sql`
  WITH RECURSIVE link(a, b) AS (
    SELECT manga_id, related_manga_id FROM manga_relation
    WHERE relation_type IN ('Sequel', 'Prequel')
    UNION ALL
    SELECT related_manga_id, manga_id FROM manga_relation
    WHERE relation_type IN ('Sequel', 'Prequel')
  ),
  chain(id) AS (
    SELECT ${malId}::int
    UNION
    SELECT l.b FROM link l INNER JOIN chain c ON l.a = c.id
  )`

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
          FROM chain c
          INNER JOIN manga m ON m.mal_id = c.id
          LEFT JOIN anime a ON a.mal_id = m.mal_id
        `),
        db.execute<MangaChainLink & Record<string, unknown>>(sql`
          ${chainIds(malId)}
          SELECT r.manga_id AS "mangaId", r.related_manga_id AS "relatedId"
          FROM manga_relation r
          WHERE r.relation_type IN ('Sequel', 'Prequel')
            AND r.manga_id IN (SELECT id FROM chain)
        `),
      ])
      return { nodes: nodes.rows, links: links.rows }
    })
  },
}
