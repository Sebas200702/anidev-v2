-- Prod SQL for feat entity-urls-descriptions (run by the maintainer, outside a transaction).
-- Default safe manga list: WHERE NOT is_adult ORDER BY score DESC NULLS LAST, ranking ASC NULLS LAST, mal_id.
-- Snapshot EXPLAIN: parallel seq scan + top-N sort 17-34 ms -> index scan 0.24 ms.
CREATE INDEX CONCURRENTLY IF NOT EXISTS manga_list_score_idx
  ON manga USING btree (score DESC NULLS LAST, ranking, mal_id)
  WHERE NOT is_adult;
ANALYZE manga;
