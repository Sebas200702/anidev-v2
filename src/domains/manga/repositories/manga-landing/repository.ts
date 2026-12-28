/**
 * Data access of the manga landing.
 *
 * @module domains/manga/repositories/manga-landing/repository
 * @remarks Every query keeps the `safe` floor: the page is shared by every
 * visitor. `manga_relation` is not used: some of its rows point at an
 * unrelated manga, so adaptations are matched by title.
 */
import { alias, safeMangaSql } from '@people/repositories/shared'
import { sql } from 'drizzle-orm'
import { LANDING_MANGA_TYPES } from './constants'
import { demographicsSql } from './demographics-sql'
import { mangaLandingLookups } from './lookups'
import { magazinesSql } from './magazines-sql'
import { pairsSql } from './pairs-sql'
import { shelfSql } from './shelf-sql'
import { hasCoverSql, list, run } from './run'
import type {
  GroupRow,
  MagazineRow,
  PairRow,
  RankedRow,
  ReadableRow,
  ShelfRow,
} from './types'

const m = alias('m')

export const mangaLandingRepository = {
  /** Best-known works with chapters: how many and in which languages. */
  findReadable: (limit: number): Promise<ReadableRow[]> =>
    run<ReadableRow>(
      '[MANGA_LANDING_READABLE]',
      sql`SELECT m.mal_id AS "malId", m.title,
          (SELECT count(DISTINCT c.number)::int FROM manga_chapter c
            WHERE c.manga_id = m.mal_id) AS chapters,
          (SELECT array_agg(l.language ORDER BY l.total DESC, l.language)
            FROM (SELECT c.language, count(*) AS total FROM manga_chapter c
              WHERE c.manga_id = m.mal_id GROUP BY c.language) l) AS languages
        FROM manga m
        WHERE ${safeMangaSql(m)}
          AND EXISTS (SELECT 1 FROM manga_chapter c WHERE c.manga_id = m.mal_id)
        ORDER BY m.members DESC NULLS LAST, m.mal_id
        LIMIT ${limit}`
    ),

  /** Shelf spines, each with its first chapter ({@link shelfSql}). */
  findShelf: (limit: number): Promise<ShelfRow[]> =>
    run<ShelfRow>('[MANGA_LANDING_SHELF]', shelfSql(limit)),

  /** Reader groups with their covers ({@link demographicsSql}). */
  findDemographics: (): Promise<GroupRow[]> =>
    run<GroupRow>('[MANGA_LANDING_DEMOGRAPHICS]', demographicsSql()),

  findTypes: (): Promise<GroupRow[]> =>
    run<GroupRow>(
      '[MANGA_LANDING_TYPES]',
      sql`SELECT m.type AS name, count(*)::int AS count,
          (SELECT array_agg(t.mal_id) FROM (
            SELECT x.mal_id FROM manga x
              WHERE x.type = m.type AND ${safeMangaSql(alias('x'))}
                AND ${hasCoverSql(alias('x'))}
              ORDER BY x.members DESC NULLS LAST, x.mal_id LIMIT 1) t)
            AS "coverIds"
        FROM manga m
        WHERE m.type IN (${list(LANDING_MANGA_TYPES)}) AND ${safeMangaSql(m)}
        GROUP BY m.type`
    ),

  /** Best-rated works, optionally only the finished ones. */
  findRanked: (limit: number, status?: 'finished'): Promise<RankedRow[]> =>
    run<RankedRow>(
      '[MANGA_LANDING_RANKED]',
      sql`SELECT m.mal_id AS "malId", m.title, m.type, m.status, m.year,
          m.chapters, m.volumes, m.score
        FROM manga m
        WHERE ${safeMangaSql(m)} AND m.score IS NOT NULL
          ${status ? sql`AND m.status = ${status}` : sql``}
        ORDER BY m.score DESC NULLS LAST, m.members DESC NULLS LAST, m.mal_id
        LIMIT ${limit}`
    ),

  /** Best-known manga-based anime next to the manga of the same title. */
  findPairs: (limit: number): Promise<PairRow[]> =>
    run<PairRow>('[MANGA_LANDING_PAIRS]', pairsSql(limit)),

  /** Magazines whose series have the most readers. */
  findMagazines: (limit: number): Promise<MagazineRow[]> =>
    run<MagazineRow>('[MANGA_LANDING_MAGAZINES]', magazinesSql(limit)),

  ...mangaLandingLookups,
}
