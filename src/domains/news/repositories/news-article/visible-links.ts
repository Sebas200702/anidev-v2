/**
 * Which story links may be shown, over a `news_story_entity l` row.
 *
 * @module domains/news/repositories/news-article/visible-links
 * @remarks Adult entries (stored `is_adult` / `is_safe` columns) and ids that
 * are not in the catalog are never linked.
 */
import { sql } from 'drizzle-orm'

export const visibleLink = sql`CASE l.entity_type
  WHEN 'anime' THEN EXISTS (SELECT 1 FROM anime e
    WHERE e.mal_id = l.entity_id AND NOT e.is_adult)
  WHEN 'manga' THEN EXISTS (SELECT 1 FROM manga e
    WHERE e.mal_id = l.entity_id AND NOT e.is_adult)
  WHEN 'character' THEN EXISTS (SELECT 1 FROM "character" e
    WHERE e.mal_id = l.entity_id AND e.is_safe)
  WHEN 'music' THEN EXISTS (SELECT 1 FROM music e
    WHERE e.id = l.entity_id AND e.is_safe)
  WHEN 'staff' THEN EXISTS (SELECT 1 FROM staff e
    WHERE e.mal_id = l.entity_id)
  ELSE EXISTS (SELECT 1 FROM producer e WHERE e.mal_id = l.entity_id)
END`
