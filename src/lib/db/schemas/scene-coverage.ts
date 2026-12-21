/**
 * @module lib/db/schemas/scene-coverage
 *
 * Which parts of an episode the crowd scene index already covers (S29).
 *
 * @remarks
 * `covered` is an `int4multirange` of media milliseconds (half-open ranges).
 * Drizzle has no native type for it, so it is a text-codec custom type; the
 * repository reads it as text and unions with the multirange `+` operator.
 * No FK to `anime`: the row is written by the verifier after a batch passed.
 */
import {
  customType,
  integer,
  pgTable,
  primaryKey,
  timestamp,
} from 'drizzle-orm/pg-core'

const int4multirange = customType<{ data: string; driverData: string }>({
  dataType: () => 'int4multirange',
})

/** Coverage row (`scene_coverage` table), one per `(animeId, episode)`. */
export const sceneCoverage = pgTable(
  'scene_coverage',
  {
    animeId: integer('anime_id').notNull(),
    episode: integer('episode').notNull(),
    covered: int4multirange('covered').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.animeId, t.episode] })]
)
