/**
 * @module lib/db/schemas/artist-media
 *
 * Images of a music artist, with the column pattern of `staff_media`.
 *
 * @remarks
 * Keyed by the internal `artist.id`, so artists without a MAL person have
 * images too. Cascade-deletes with the parent artist.
 *
 * @see {@link module:lib/db/schemas/artist} for the parent entity
 */
import {
  type AnyPgColumn,
  index,
  integer,
  pgTable,
  serial,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { artist } from '@db/schemas/artist'

/** Image URLs (`artist_media` table) of a music artist. */
export const artistMedia = pgTable(
  'artist_media',
  {
    id: serial('id').primaryKey(),
    artistId: integer('artist_id')
      .notNull()
      .references(() => artist.id, { onDelete: 'cascade' }),
    mediaType: text('media_type').notNull(),
    src: text('src').notNull(),
    size: text('size'),
    /** Source of the asset (animethemes, wikidata, …). */
    source: text('source'),
    /** Preference among variants of one `mediaType` (lower first). */
    priority: integer('priority').notNull().default(100),
    /** What the licence asks a page to show next to the picture. */
    license: text('license'),
    licenseUrl: text('license_url'),
    author: text('author'),
    filePageUrl: text('file_page_url'),
    /** The row holding the same picture; set rows are not shown. */
    duplicateOf: integer('duplicate_of').references(
      (): AnyPgColumn => artistMedia.id,
      { onDelete: 'set null' }
    ),
  },
  (t) => [
    index('artist_media_artist_id_type_priority_idx').on(
      t.artistId,
      t.mediaType,
      t.priority
    ),
    uniqueIndex('artist_media_entity_type_src_unique').on(
      t.artistId,
      t.mediaType,
      t.src
    ),
    // Keeps the self reference cheap to clear when rows are deleted.
    index('artist_media_duplicate_of_idx')
      .on(t.duplicateOf)
      .where(sql`${t.duplicateOf} IS NOT NULL`),
  ]
)
