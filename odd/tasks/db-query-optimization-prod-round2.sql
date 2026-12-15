CREATE INDEX CONCURRENTLY IF NOT EXISTS manga_serialization_idx ON manga (serialization);
ANALYZE manga;
