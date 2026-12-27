import { pgTable, integer, text } from 'drizzle-orm/pg-core'

import { searchFoldIndex } from '@db/schemas/search-fold-index'

/**
 * A manga magazine. It shares its MAL number with the producer stub of the same
 * id, but owns its data: a company and a magazine under one number differ.
 *
 * @remarks Written by the scraper and by `scripts/copy-magazines.ts`.
 */
export const magazine = pgTable(
  'magazine',
  {
    malId: integer('mal_id').primaryKey(),
    name: text('name').notNull(),
    nameNative: text('name_native'),
    publisher: text('publisher'),
    demographic: text('demographic'),
    established: text('established'),
    about: text('about'),
    website: text('website'),
    country: text('country'),
  },
  (t) => [searchFoldIndex('magazine_name_fold_trgm_idx', t.name)]
)
