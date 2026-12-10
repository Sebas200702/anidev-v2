/**
 * ORDER BY of the character search with a query, one per sort.
 *
 * @module domains/people/repositories/character-search/order
 * @remarks
 * `relevance` is the match ranking (closest name first, then MAL records
 * before legacy AniList twins, main roles and the work's members); the other
 * sorts keep that ranking only as a tie-break.
 */
import { character } from '@db/schemas/character'
import {
  CHARACTER_SEARCH_FULL_WINDOW,
  SYNTHETIC_CHARACTER_ID_FLOOR,
} from '@people/constants'
import type { PeopleSearchSort } from '@people/types'
import { sql, type SQL } from 'drizzle-orm'

const relevanceSql = sql`candidates.tier,
  (${character.malId} >= ${SYNTHETIC_CHARACTER_ID_FLOOR}),
  COALESCE(best.main, matched.main) DESC NULLS LAST,
  COALESCE(best.members, matched.members) DESC NULLS LAST,
  ${character.malId}`

/** ORDER BY body per sort; built from schema columns, so it lives here. */
const orderBySort: Record<PeopleSearchSort, SQL> = {
  relevance: relevanceSql,
  favorites: sql`${character.favorites} DESC NULLS LAST, ${relevanceSql}`,
  name: sql`${character.name}, ${character.malId}`,
}

/** ORDER BY body of a text search (`relevance` when unset). */
export const characterSearchOrderSql = (sort?: PeopleSearchSort): SQL =>
  orderBySort[sort ?? 'relevance']

/**
 * Candidate window of a page: `relevance` only scores the tiers the page
 * reaches; any other order needs every candidate.
 */
export const characterSearchWindow = (
  sort: PeopleSearchSort | undefined,
  pageEnd: number
): number =>
  !sort || sort === 'relevance' ? pageEnd : CHARACTER_SEARCH_FULL_WINDOW
