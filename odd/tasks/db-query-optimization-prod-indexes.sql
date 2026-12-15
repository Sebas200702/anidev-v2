CREATE INDEX CONCURRENTLY IF NOT EXISTS manga_title_lower_idx ON manga (lower(title));
CREATE INDEX CONCURRENTLY IF NOT EXISTS manga_title_english_lower_idx ON manga (lower(title_english));
CREATE INDEX CONCURRENTLY IF NOT EXISTS anime_members_mal_id_idx ON anime (members DESC NULLS LAST, mal_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS manga_members_mal_id_idx ON manga (members DESC NULLS LAST, mal_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS character_favorites_mal_id_idx ON character (favorites DESC NULLS LAST, mal_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS anime_score_rank_mal_id_idx ON anime (score DESC NULLS LAST, rank ASC NULLS LAST, mal_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS anime_airing_popularity_rank_idx ON anime (((status = 'Currently Airing')) DESC NULLS LAST, popularity_rank) WHERE popularity_rank > 0;
CREATE INDEX CONCURRENTLY IF NOT EXISTS manga_publishing_popularity_rank_idx ON manga (((status = 'currently_publishing')) DESC NULLS LAST, popularity_rank) WHERE popularity_rank > 0;
ANALYZE anime; ANALYZE manga; ANALYZE character;
