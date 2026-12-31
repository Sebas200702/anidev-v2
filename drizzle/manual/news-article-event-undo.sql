-- Undo of news-article-event-prod.sql. It loses the history. Run the previous
-- app version first: this one cannot save articles without the table.
BEGIN;
SET LOCAL lock_timeout = '5s';
DROP TABLE IF EXISTS news_article_event;
COMMIT;
