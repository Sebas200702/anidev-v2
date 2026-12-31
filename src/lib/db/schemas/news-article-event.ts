/**
 * @module lib/db/schemas/news-article-event
 *
 * What happened to a news article (`news_article_event`): one row per version
 * or action.
 *
 * @remarks
 * Append only: no code updates or deletes a row. No row holds text of a source
 * page, only its address, the time it was read and a hash.
 */
import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'
import { user } from './auth-schema'
import { newsArticle } from './news-article'

export const newsArticleEvent = pgTable(
  'news_article_event',
  {
    id: serial('id').primaryKey(),
    // Restrict: an article with a history stays.
    articleId: integer('article_id')
      .notNull()
      .references(() => newsArticle.id, { onDelete: 'restrict' }),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
    actor: text('actor', { enum: ['system', 'person'] }).notNull(),
    // Set null: deleting an account keeps what it did.
    actorId: text('actor_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    kind: text('kind', {
      enum: [
        'written',
        'rewritten',
        'read',
        'edited',
        'published',
        'unpublished',
        'discarded',
        'restored',
      ],
    }).notNull(),
    /** The three only when the text changed. */
    title: text('title'),
    standfirst: text('standfirst'),
    body: jsonb('body'),
    /** The article's doubts at that time. */
    doubts: jsonb('doubts').notNull().default([]),
    details: jsonb('details').notNull().default({}),
  },
  (t) => [
    index('news_article_event_article_idx').on(t.articleId, t.at),
    index('news_article_event_decision_idx')
      .on(t.at.desc(), t.id.desc())
      .where(
        sql`${t.actor} = 'person' AND ${t.kind} IN ('published', 'discarded')`
      ),
    check(
      'news_article_event_actor_check',
      sql`${t.actor} IN ('system', 'person')`
    ),
    check(
      'news_article_event_kind_check',
      sql`${t.kind} IN ('written', 'rewritten', 'read', 'edited', 'published',
        'unpublished', 'discarded', 'restored')`
    ),
    check(
      'news_article_event_details_check',
      sql`jsonb_typeof(${t.details}) = 'object'`
    ),
  ]
)
