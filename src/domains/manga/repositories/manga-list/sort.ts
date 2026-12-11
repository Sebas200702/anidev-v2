/**
 * ORDER BY builder for paginated printed-media (manga) list queries.
 *
 * @module domains/manga/repositories/manga-list/sort
 * @remarks
 * Maps the whitelisted `sort`/`order` filters to Drizzle order fragments and
 * always appends `manga.malId` as a unique secondary key so `LIMIT`/`OFFSET`
 * pages are deterministic. Never interpolates raw input into SQL.
 */
import { manga, mangaTitleSynonym } from '@db/schemas/manga'
import type { mangaSortFields } from '@manga/schemas'
import {
  bestMatchTierSql,
  bestSimilaritySql,
  relevanceOrderSql,
  type RelatedTexts,
} from '@lib/db/text-rank'
import { asc, sql, type SQL } from 'drizzle-orm'

type MangaSortField = (typeof mangaSortFields)[number]

/** Primary-sort column per whitelisted field. */
const sortColumn = {
  score: manga.score,
  year: manga.year,
  title: manga.title,
  popularity: manga.members,
} satisfies Record<MangaSortField, unknown>

const titles = (): SQL[] => [
  sql`${manga.title}`,
  sql`${manga.titleEnglish}`,
  sql`${manga.titleJapanese}`,
]

const synonyms: RelatedTexts = {
  from: sql`${mangaTitleSynonym}`,
  text: sql`${mangaTitleSynonym.title}`,
  where: sql`${mangaTitleSynonym.mangaId} = ${manga.malId}`,
}

/** Closest match first: best tier across every title, then popularity. */
const relevanceSort = (query: string): SQL[] =>
  relevanceOrderSql({
    tier: bestMatchTierSql(titles(), query, synonyms),
    popularity: sql`${manga.members}`,
    similarity: bestSimilaritySql(titles(), query),
    length: sql`length(${manga.title})`,
    id: sql`${manga.malId}`,
  })

/**
 * Builds the ORDER BY fragments (primary field + `malId` tiebreaker).
 *
 * @param filters - `sort`, `order` (default `desc`) and `query`
 * @remarks Without an explicit `sort`, a search (`query`) ranks the closest
 *   title first (ignoring `order`) and a plain list sorts by `score`. The
 *   primary field is always `NULLS LAST`, so rows missing the sorted value
 *   trail the list.
 * @returns Ordered Drizzle `SQL` fragments for `.orderBy(...)`
 *
 * @example
 * ```ts
 * db.select().from(manga).orderBy(...buildMangaListSort({ sort: 'year' }))
 * ```
 */
export const buildMangaListSort = ({
  sort,
  order = 'desc',
  query,
}: {
  sort?: MangaSortField
  order?: 'asc' | 'desc'
  query?: string
}): SQL[] => {
  const term = query?.trim()
  if (!sort && term) return relevanceSort(term)

  const field = sort ?? 'score'
  const column = sortColumn[field]
  // Postgres sorts NULL first under DESC, which would lead the default
  // (score desc) list with unscored titles; pin them last in both directions.
  const primary =
    order === 'asc'
      ? sql`${column} asc nulls last`
      : sql`${column} desc nulls last`

  // Equal scores follow the MAL rank the cards show (#5 before #6).
  const tiebreak =
    field === 'score' ? [sql`${manga.ranking} asc nulls last`] : []

  return [primary, ...tiebreak, asc(manga.malId)]
}
