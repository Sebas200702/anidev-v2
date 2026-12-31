/**
 * @module lib/db/schemas/anime-indexes
 *
 * Indexes of the `anime` table, apart from its columns.
 *
 * @see {@link module:lib/db/schemas/anime}
 */
import { sql } from 'drizzle-orm'
import { type ExtraConfigColumn, index } from 'drizzle-orm/pg-core'
import { searchFoldIndex } from './search-fold-index'

/** Columns of `anime` that an index reads. */
type IndexedColumn =
  | 'year'
  | 'season'
  | 'score'
  | 'status'
  | 'type'
  | 'rating'
  | 'broadcastDay'
  | 'malId'
  | 'members'
  | 'title'
  | 'titleEnglish'
  | 'isAdult'
  | 'rank'
  | 'popularityRank'
  | 'titleJapanese'

/** The extra config of the `anime` table. */
export const animeIndexes = (t: Record<IndexedColumn, ExtraConfigColumn>) => [
  index('anime_year_idx').on(t.year),
  index('anime_season_idx').on(t.season),
  index('anime_score_idx').on(t.score),
  index('anime_status_idx').on(t.status),
  index('anime_type_idx').on(t.type),
  index('anime_rating_idx').on(t.rating),
  index('anime_broadcast_day_idx').on(t.broadcastDay),
  // Covering lookup for joins that only need the parental floor and the
  // popularity of an anime (search filters, ranking, enrichment): an
  // index-only nested loop instead of a hash over the whole (wide) table.
  index('anime_mal_id_rating_members_idx').on(t.malId, t.rating, t.members),
  // Case-insensitive title equality (manga preview adaptation lookup).
  index('anime_title_lower_idx').on(sql`lower(${t.title})`),
  index('anime_title_english_lower_idx').on(sql`lower(${t.titleEnglish})`),
  // Keyset/ordered lists: most members, best score/rank, airing-first popularity.
  // Index-only scans of the `safe` catalog (`NOT is_adult`), e.g. its counts.
  index('anime_safe_mal_id_idx')
    .on(t.malId)
    .where(sql`NOT ${t.isAdult}`),
  // Index-only format counts of the `safe` catalog.
  index('anime_safe_type_idx')
    .on(t.type)
    .where(sql`NOT ${t.isAdult}`),
  index('anime_members_mal_id_idx').on(t.members.desc().nullsLast(), t.malId),
  index('anime_score_rank_mal_id_idx').on(
    t.score.desc().nullsLast(),
    t.rank.asc().nullsLast(),
    t.malId
  ),
  index('anime_airing_popularity_rank_idx')
    .on(
      sql`((${t.status} = 'Currently Airing')) DESC NULLS LAST`,
      t.popularityRank
    )
    .where(sql`${t.popularityRank} > 0`),
  searchFoldIndex('anime_title_fold_trgm_idx', t.title),
  searchFoldIndex('anime_title_english_fold_trgm_idx', t.titleEnglish),
  searchFoldIndex('anime_title_japanese_fold_trgm_idx', t.titleJapanese),
]
