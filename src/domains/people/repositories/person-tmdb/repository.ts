/**
 * The only reader of `person_tmdb`.
 *
 * @module domains/people/repositories/person-tmdb/repository
 * @remarks
 * TMDB's terms limit caching to 6 months. A row is shown while younger than
 * 180 days less the time a public page may stay in the edge and browser caches
 * (1 h fresh, 24 h stale, 5 min browser), so no cached copy outlives 180 days.
 */
import { db } from '@db/client'
import { personTmdb } from '@db/schemas/person-tmdb'
import { wrapDb } from '@shared/errors/db-errors'
import type { TmdbPerson } from '@people/types'
import { and, eq, gt, sql } from 'drizzle-orm'

const TMDB_MAX_AGE_DAYS = 180
/** Longest a page may be served from a cache, rounded up. */
const PAGE_CACHE_DAYS = 2

/** Repository of the TMDB metadata of one person. */
export const personTmdbRepository = {
  /**
   * @returns The row while it may still be shown, else `null`
   * @throws {InfraError} On database failure
   */
  async getFresh(staffId: number): Promise<TmdbPerson | null> {
    return wrapDb('[GET_PERSON_TMDB]', { staffId }, async () => {
      const age = TMDB_MAX_AGE_DAYS - PAGE_CACHE_DAYS
      const [row] = await db
        .select({
          tmdbId: personTmdb.tmdbId,
          imdbId: personTmdb.imdbId,
          birthday: personTmdb.birthday,
          deathday: personTmdb.deathday,
          birthplace: personTmdb.birthplace,
          aliases: personTmdb.aliases,
          homepage: personTmdb.homepage,
          biography: personTmdb.biography,
        })
        .from(personTmdb)
        .where(
          and(
            eq(personTmdb.staffId, staffId),
            gt(personTmdb.fetchedAt, sql`now() - make_interval(days => ${age})`)
          )
        )
        .limit(1)
      return row ?? null
    })
  },
}
