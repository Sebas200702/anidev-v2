/**
 * @module lib/db/schemas/news-story
 *
 * Stories of the news section (`news_story`): a group of source signals about
 * one event, and the catalog entries it talks about (`news_story_entity`).
 *
 * @remarks
 * The scraper writes these rows, so every rule lives in the database.
 */
import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  real,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

export const NEWS_STORY_TYPES = [
  'announcement',
  'date',
  'trailer',
  'cast',
  'music',
  'interview',
  'obituary',
  'industry',
  'other',
] as const

/** `producer` and `magazine` share one table, so the type is what tells. */
export const NEWS_ENTITY_TYPES = [
  'anime',
  'manga',
  'character',
  'staff',
  'producer',
  'magazine',
  'music',
] as const

export const newsStory = pgTable(
  'news_story',
  {
    id: serial('id').primaryKey(),
    type: text('type', { enum: NEWS_STORY_TYPES }).notNull().default('other'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      'news_story_type_check',
      sql`${t.type} IN ('announcement', 'date', 'trailer', 'cast', 'music',
        'interview', 'obituary', 'industry', 'other')`
    ),
  ]
)

/**
 * Story to catalog entry. `entityId` has no foreign key (it points to one of
 * six tables); reads drop ids that are missing or adult.
 */
export const newsStoryEntity = pgTable(
  'news_story_entity',
  {
    // A link means nothing without its story.
    storyId: integer('story_id')
      .notNull()
      .references(() => newsStory.id, { onDelete: 'cascade' }),
    entityType: text('entity_type', { enum: NEWS_ENTITY_TYPES }).notNull(),
    entityId: integer('entity_id').notNull(),
    confidence: real('confidence').notNull(),
    isMain: boolean('is_main').notNull().default(false),
  },
  (t) => [
    primaryKey({ columns: [t.storyId, t.entityType, t.entityId] }),
    index('news_story_entity_target_idx').on(t.entityType, t.entityId),
    check(
      'news_story_entity_type_check',
      sql`${t.entityType} IN ('anime', 'manga', 'character', 'staff',
        'producer', 'magazine', 'music')`
    ),
    check(
      'news_story_entity_confidence_check',
      sql`${t.confidence} BETWEEN 0 AND 1`
    ),
  ]
)
