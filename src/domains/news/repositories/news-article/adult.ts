/**
 * Whether a story links an adult entry, doubtful main one included.
 *
 * @module domains/news/repositories/news-article/adult
 */
import { LINK_MIN_CONFIDENCE } from '@news/utils/news-links'
import { sql } from 'drizzle-orm'

export const adultLinkSql = (storyId: number) => sql`SELECT 1
  FROM news_story_entity l
  WHERE l.story_id = ${storyId}
    AND (l.is_main OR l.confidence >= ${sql.raw(`${LINK_MIN_CONFIDENCE}::real`)})
    AND CASE l.entity_type
      WHEN 'anime' THEN EXISTS (SELECT 1 FROM anime e
        WHERE e.mal_id = l.entity_id AND e.is_adult)
      WHEN 'manga' THEN EXISTS (SELECT 1 FROM manga e
        WHERE e.mal_id = l.entity_id AND e.is_adult)
      WHEN 'character' THEN EXISTS (SELECT 1 FROM "character" e
        WHERE e.mal_id = l.entity_id AND NOT e.is_safe)
      WHEN 'music' THEN EXISTS (SELECT 1 FROM music e
        WHERE e.id = l.entity_id AND NOT e.is_safe)
      ELSE false
    END
  LIMIT 1`
