-- news_article_event: the append-only history of news articles. Same
-- statements as migration 0067. It only adds; the previous app version keeps
-- working on the result. Run it with psql outside any transaction, and again if
-- it hits lock_timeout. Undo: news-article-event-undo.sql.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE IF NOT EXISTS news_article_event (
  id serial PRIMARY KEY,
  article_id integer NOT NULL
    CONSTRAINT news_article_event_article_id_news_article_id_fk
    REFERENCES news_article (id) ON DELETE RESTRICT,
  at timestamptz DEFAULT now() NOT NULL,
  actor text NOT NULL,
  actor_id text
    CONSTRAINT news_article_event_actor_id_user_id_fk
    REFERENCES "user" (id) ON DELETE SET NULL,
  kind text NOT NULL,
  title text,
  standfirst text,
  body jsonb,
  doubts jsonb DEFAULT '[]'::jsonb NOT NULL,
  details jsonb DEFAULT '{}'::jsonb NOT NULL,
  CONSTRAINT news_article_event_actor_check
    CHECK (actor IN ('system', 'person')),
  CONSTRAINT news_article_event_kind_check
    CHECK (kind IN ('written', 'rewritten', 'read', 'edited', 'published',
      'unpublished', 'discarded', 'restored')),
  CONSTRAINT news_article_event_details_check
    CHECK (jsonb_typeof(details) = 'object')
);
CREATE INDEX IF NOT EXISTS news_article_event_article_idx
  ON news_article_event USING btree (article_id, at);
CREATE INDEX IF NOT EXISTS news_article_event_decision_idx
  ON news_article_event USING btree (at DESC NULLS LAST, id DESC NULLS LAST)
  WHERE actor = 'person' AND kind IN ('published', 'discarded');
COMMIT;
