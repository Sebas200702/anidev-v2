/**
 * @module lib/db/schemas/artist-external
 *
 * Ids of a music artist in external catalogs, one row per artist.
 *
 * @see {@link module:lib/db/schemas/artist} for the parent entity
 */
import { integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import { artist } from '@db/schemas/artist'

/** External ids (`artist_external_ids` table) of a music artist. */
export const artistExternalIds = pgTable('artist_external_ids', {
  artistId: integer('artist_id')
    .primaryKey()
    .references(() => artist.id, { onDelete: 'cascade' }),
  animethemesId: integer('animethemes_id'),
  animethemesSlug: text('animethemes_slug'),
  malPersonId: integer('mal_person_id'),
  anilistId: integer('anilist_id'),
  anidbId: integer('anidb_id'),
  annId: integer('ann_id'),
  spotifyId: text('spotify_id'),
  musicbrainzId: text('musicbrainz_id'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})
