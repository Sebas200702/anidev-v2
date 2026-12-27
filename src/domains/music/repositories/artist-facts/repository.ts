/**
 * Facts, external ids and memberships of one artist, one bounded query each.
 *
 * @module domains/music/repositories/artist-facts/repository
 */
import { db } from '@db/client'
import { artist } from '@db/schemas/artist'
import { artistExternalIds } from '@db/schemas/artist-external'
import { artistMember } from '@db/schemas/artist-member'
import { artistFact } from '@db/schemas/entity-fact'
import { artistMediaSql } from '@media/repositories/artist-media'
import type { ArtistMembershipRow } from '@music/types'
import type { FactRow } from '@people/utils/entity-facts'
import type { ExternalIdRow } from '@people/utils/external-id-links'
import { wrapDb } from '@shared/errors/db-errors'
import { and, asc, eq, isNull, or, sql } from 'drizzle-orm'

/** Most rows one page reads from a fact or membership table. */
const ROW_LIMIT = 200

/** Repository of what an artist page lists about the artist. */
export const artistFactsRepository = {
  /** @throws {InfraError} On database failure */
  async getFacts(id: number): Promise<FactRow[]> {
    return wrapDb('[GET_ARTIST_FACTS]', { id }, async () => {
      return await db
        .select({
          kind: artistFact.kind,
          value: artistFact.value,
          // Through the whole row, so it reads `null` before the column exists.
          details: sql<unknown>`to_jsonb(${artistFact}) -> 'details'`,
        })
        .from(artistFact)
        .where(eq(artistFact.ownerId, id))
        .orderBy(
          asc(artistFact.kind),
          asc(artistFact.position),
          asc(artistFact.value)
        )
        .limit(ROW_LIMIT)
    })
  },

  /**
   * The one `artist_external_ids` row as `source`/`value` pairs.
   *
   * @throws {InfraError} On database failure
   */
  async getExternalIds(id: number): Promise<ExternalIdRow[]> {
    return wrapDb('[GET_ARTIST_IDS]', { id }, async () => {
      const [row] = await db
        .select()
        .from(artistExternalIds)
        .where(eq(artistExternalIds.artistId, id))
        .limit(1)
      if (!row) return []
      return Object.entries({
        anidb: row.anidbId,
        anilist: row.anilistId,
        animethemes: row.animethemesSlug,
        ann: row.annId,
        musicbrainz: row.musicbrainzId,
        spotify: row.spotifyId,
      }).flatMap(([source, value]) =>
        value ? [{ source, value: String(value) }] : []
      )
    })
  },

  /**
   * The groups of the artist and the members of the group, the other end of
   * each membership.
   *
   * @throws {InfraError} On database failure
   */
  async getMemberships(id: number): Promise<ArtistMembershipRow[]> {
    return wrapDb('[GET_ARTIST_MEMBERS]', { id }, async () => {
      return await db
        .select({
          isMember: sql<boolean>`${artistMember.groupId} = ${id}`,
          id: artist.id,
          name: artist.name,
          media: artistMediaSql(artist.id),
        })
        .from(artistMember)
        .innerJoin(
          artist,
          sql`${artist.id} = case when ${artistMember.groupId} = ${id} then ${artistMember.memberId} else ${artistMember.groupId} end`
        )
        .where(
          and(
            or(eq(artistMember.groupId, id), eq(artistMember.memberId, id)),
            isNull(artist.mergedInto)
          )
        )
        .orderBy(asc(artist.name))
        .limit(ROW_LIMIT)
    })
  },
}
