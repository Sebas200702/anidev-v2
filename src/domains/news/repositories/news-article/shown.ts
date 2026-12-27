/**
 * Fingerprint of the sources and links of a story: the public article reads
 * them live, so a publish covers only the set the editor was shown.
 *
 * @module domains/news/repositories/news-article/shown
 */
import { sql } from 'drizzle-orm'

export const shownSql = (storyId: number) => sql`SELECT md5(
  (SELECT coalesce(json_agg(json_build_array(source_name, url)
      ORDER BY url), '[]')::text
    FROM news_signal WHERE story_id = ${storyId}) ||
  (SELECT coalesce(json_agg(json_build_array(entity_type, entity_id,
      confidence, is_main) ORDER BY entity_type, entity_id), '[]')::text
    FROM news_story_entity WHERE story_id = ${storyId})
) AS shown`
