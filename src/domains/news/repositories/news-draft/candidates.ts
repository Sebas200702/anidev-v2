/**
 * The entries a story may be about, and the link the composer chooses.
 *
 * @module domains/news/repositories/news-draft/candidates
 */
import { db } from '@db/client'
import type {
  Candidate,
  CandidateRef,
  Kinship,
} from '@news/utils/story-candidates'
import { DERIVED_CONFIDENCE, LINK_MIN_CONFIDENCE } from '@news/utils/news-links'
import { sql } from 'drizzle-orm'
import { lockStory } from './settle'

const idsOf = (refs: CandidateRef[], type: CandidateRef['type']) => {
  const ids = refs.filter((ref) => ref.type === type).map(({ id }) => id)
  return sql`ANY(${`{${ids.join()}}`}::int[])`
}

/** Adult entries and ids outside the catalog are not returned. */
export const findCandidates = async (
  refs: CandidateRef[]
): Promise<Candidate[]> => {
  const found = await db.execute(sql`
    SELECT 'anime' AS type, mal_id AS id, title, type AS format,
      to_char(aired_from, 'YYYY-MM-DD') AS start,
      coalesce(status = 'Not yet aired', false) AS "isUpcoming",
      array_remove(ARRAY[title_english, title_japanese], NULL) || ARRAY(
        SELECT s.title FROM anime_title_synonym s WHERE s.anime_id = mal_id
      ) AS titles
    FROM anime WHERE mal_id = ${idsOf(refs, 'anime')} AND NOT is_adult
    UNION ALL
    SELECT 'manga', mal_id, title, type,
      to_char(published_from, 'YYYY-MM-DD'), false,
      array_remove(ARRAY[title_english], NULL)
    FROM manga WHERE mal_id = ${idsOf(refs, 'manga')} AND NOT is_adult`)
  return found.rows as unknown as Candidate[]
}

/** `Character` and `Other` also tie works of different franchises. */
const CLOSE = sql`NOT IN ('Character', 'Other')`
/** Whoever writes the original, not an illustrator or a director. */
const WRITES = sql`~* 'story|author|original creator'`

/**
 * Pairs of one franchise. A shared title proves nothing, all candidates share
 * it: a relation does, or the same original author.
 */
export const findKinship = async (refs: CandidateRef[]): Promise<Kinship[]> => {
  const [anime, manga] = [idsOf(refs, 'anime'), idsOf(refs, 'manga')]
  const found = await db.execute(sql`
    WITH writer AS (
      SELECT 'anime' AS type, anime_id AS id, staff_id FROM anime_staff
      WHERE anime_id = ${anime} AND role ${WRITES}
      UNION
      SELECT 'manga', manga_id, staff_id FROM manga_staff
      WHERE manga_id = ${manga} AND role ${WRITES}
    )
    SELECT 'anime' AS a, anime_id AS "aId", 'anime' AS b,
      related_anime_id AS "bId"
    FROM anime_relation WHERE anime_id = ${anime}
      AND related_anime_id = ${anime} AND relation_type ${CLOSE}
    UNION
    SELECT 'manga', manga_id, 'manga', related_manga_id
    FROM manga_relation WHERE manga_id = ${manga}
      AND related_manga_id = ${manga} AND relation_type ${CLOSE}
    UNION
    SELECT x.type, x.id, y.type, y.id FROM writer x
    JOIN writer y USING (staff_id)
    WHERE (x.type, x.id) < (y.type, y.id)`)
  return found.rows.map(
    ({ a, aId, b, bId }) =>
      [
        { type: a, id: aId },
        { type: b, id: bId },
      ] as Kinship
  )
}

/**
 * Makes the entry the story's main one, below what the gate and the public
 * page take for sure: it helps the editor, who confirms it.
 *
 * @param isSure - A person found by their whole name and a second fact
 * @returns `false` when a sure main link or a person's article is there now
 */
export const linkMain = (
  storyId: number,
  { type, id }: CandidateRef | { type: 'staff'; id: number },
  isSure = false
): Promise<boolean> =>
  db.transaction(async (tx) => {
    await lockStory(tx, storyId)
    const sure = sql.raw(`${LINK_MIN_CONFIDENCE}::real`)
    const given = isSure ? LINK_MIN_CONFIDENCE : DERIVED_CONFIDENCE
    const derived = sql.raw(`${given}::real`)
    const taken = await tx.execute(sql`SELECT 1 FROM news_story_entity
        WHERE story_id = ${storyId} AND is_main AND confidence >= ${sure}
      UNION ALL SELECT 1 FROM news_article WHERE story_id = ${storyId}
        AND (status <> 'draft' OR approved_at IS NOT NULL
          OR composed_by = 'person' OR created_at <> updated_at)`)
    if (taken.rows.length > 0) return false
    await tx.execute(sql`UPDATE news_story_entity SET is_main = false
      WHERE story_id = ${storyId} AND is_main`)
    await tx.execute(sql`INSERT INTO news_story_entity
        (story_id, entity_type, entity_id, confidence, is_main)
      VALUES (${storyId}, ${type}, ${id}, ${derived}, true)
      ON CONFLICT (story_id, entity_type, entity_id)
      DO UPDATE SET is_main = true, confidence = ${derived}`)
    return true
  })
