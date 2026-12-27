/**
 * @module lib/db/schemas/magazine-media
 *
 * Logos of manga magazines, with the licence each file is published under.
 *
 * @remarks
 * Cascade-deletes with the magazine. Written by the scraper.
 */
import {
  index,
  integer,
  pgTable,
  serial,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { magazine } from '@db/schemas/magazine'

/**
 * Media of a magazine (`magazine_media`), in the standard media layout plus
 * the attribution of the file.
 *
 * @remarks `license`, `licenseUrl`, `author` and `filePageUrl` are what a
 * licence such as CC BY-SA asks a page to show next to the image.
 */
export const magazineMedia = pgTable(
  'magazine_media',
  {
    id: serial('id').primaryKey(),
    magazineId: integer('magazine_id')
      .notNull()
      .references(() => magazine.malId, { onDelete: 'cascade' }),
    mediaType: text('media_type').notNull(),
    src: text('src').notNull(),
    size: text('size'),
    /** Origin of the asset (`wikimedia`…). */
    source: text('source'),
    /** Order of preference within a media type (lower first). */
    priority: integer('priority').notNull().default(100),
    license: text('license'),
    licenseUrl: text('license_url'),
    author: text('author'),
    /** Page that describes the file (the Commons file page). */
    filePageUrl: text('file_page_url'),
  },
  (t) => [
    index('magazine_media_magazine_id_type_priority_idx').on(
      t.magazineId,
      t.mediaType,
      t.priority
    ),
    uniqueIndex('magazine_media_entity_type_src_unique').on(
      t.magazineId,
      t.mediaType,
      t.src
    ),
  ]
)
