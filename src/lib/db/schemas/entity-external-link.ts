/**
 * @module lib/db/schemas/entity-external-link
 *
 * Official sites, wikis and social profiles of artists, staff and producers.
 *
 * @remarks
 * Same shape as {@link module:lib/db/schemas/external-link}: one table per
 * entity with a real foreign key. `source` records where a link came from.
 */
import {
  integer,
  pgTable,
  serial,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

import { artist } from '@db/schemas/artist'
import { magazine } from '@db/schemas/magazine'
import { producer } from '@db/schemas/producer'
import { staff } from '@db/schemas/staff'

const linkColumns = () => ({
  site: text('site').notNull(),
  url: text('url').notNull(),
  type: text('type'),
  icon: text('icon'),
  source: text('source'),
})

/** External link of an artist (`artist_external_link` table). */
export const artistExternalLink = pgTable(
  'artist_external_link',
  {
    id: serial('id').primaryKey(),
    artistId: integer('artist_id')
      .notNull()
      .references(() => artist.id, { onDelete: 'cascade' }),
    ...linkColumns(),
  },
  (t) => [
    uniqueIndex('artist_external_link_artist_id_url_unique').on(
      t.artistId,
      t.url
    ),
  ]
)

/** External link of a staff member (`staff_external_link` table). */
export const staffExternalLink = pgTable(
  'staff_external_link',
  {
    id: serial('id').primaryKey(),
    staffId: integer('staff_id')
      .notNull()
      .references(() => staff.malId, { onDelete: 'cascade' }),
    ...linkColumns(),
  },
  (t) => [
    uniqueIndex('staff_external_link_staff_id_url_unique').on(t.staffId, t.url),
  ]
)

/** External link of a producer (`producer_external_link` table). */
export const producerExternalLink = pgTable(
  'producer_external_link',
  {
    id: serial('id').primaryKey(),
    producerId: integer('producer_id')
      .notNull()
      .references(() => producer.malId, { onDelete: 'cascade' }),
    ...linkColumns(),
  },
  (t) => [
    uniqueIndex('producer_external_link_producer_id_url_unique').on(
      t.producerId,
      t.url
    ),
  ]
)

export const magazineExternalLink = pgTable(
  'magazine_external_link',
  {
    id: serial('id').primaryKey(),
    magazineId: integer('magazine_id')
      .notNull()
      .references(() => magazine.malId, { onDelete: 'cascade' }),
    ...linkColumns(),
  },
  (t) => [
    uniqueIndex('magazine_external_link_magazine_id_url_unique').on(
      t.magazineId,
      t.url
    ),
  ]
)
