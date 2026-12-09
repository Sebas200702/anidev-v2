-- Manual cases 2/7: synthetic songs (id >= 1e9) skipped by 02-entities.sql
-- because several real songs of the same anime/type are eligible twins
-- (same sequence and similarity >= 0.5, or similarity >= 0.85 one-to-one).
-- Eligibility below copies the 02 rules. One row per (synthetic, candidate).
-- Read-only. Run: psql --csv -f 02-synthetic-song.sql
\set QUIET on
\set ON_ERROR_STOP on
BEGIN READ ONLY;

WITH cand AS (
  SELECT s.anime_id, s.music_id AS sid, r.music_id AS rid,
    coalesce(s.sequence = r.sequence, false) AS same_seq,
    similarity(lower(trim(ms.title)), lower(trim(mr.title))) AS sim
  FROM anime_music s
  JOIN music ms ON ms.id = s.music_id AND ms.id >= 1000000000
  JOIN anime_music r ON r.anime_id = s.anime_id
  JOIN music mr ON mr.id = r.music_id AND mr.type = ms.type
    AND mr.id < 1000000000 AND mr.id NOT BETWEEN 999000000 AND 999999999
), elig AS (
  SELECT DISTINCT sid, rid FROM cand WHERE same_seq AND sim >= 0.5
  UNION
  SELECT DISTINCT c.sid, c.rid FROM cand c
  WHERE c.sim >= 0.85
    AND (SELECT count(DISTINCT x.rid) FROM cand x WHERE x.sid = c.sid AND x.sim >= 0.85) = 1
    AND (SELECT count(DISTINCT x.sid) FROM cand x WHERE x.rid = c.rid AND x.sim >= 0.85) = 1
), amb AS (SELECT sid FROM elig GROUP BY sid HAVING count(*) > 1)
SELECT a.mal_id AS anime_id, a.title AS anime_title,
  ms.id AS synthetic_id, ms.type, ms.title AS synthetic_title, sa.sequence AS synthetic_sequence,
  sa.episodes AS synthetic_episodes,
  (SELECT string_agg(ar.name, '; ' ORDER BY ar.name) FROM music_artist x JOIN artist ar ON ar.id = x.artist_id
    WHERE x.music_id = ms.id) AS synthetic_artists,
  mr.id AS candidate_id, mr.title AS candidate_title, ra.sequence AS candidate_sequence,
  ra.episodes AS candidate_episodes, round(c.sim::numeric, 2) AS similarity,
  (c.sim >= 0.5 AND c.same_seq) AS eligible_same_seq,
  (SELECT string_agg(ar.name, '; ' ORDER BY ar.name) FROM music_artist x JOIN artist ar ON ar.id = x.artist_id
    WHERE x.music_id = mr.id) AS candidate_artists,
  (SELECT count(*) FROM music_stream WHERE music_id = mr.id) AS candidate_streams,
  (SELECT count(*) FROM music_media WHERE music_id = mr.id) AS candidate_media
FROM amb JOIN elig e USING (sid)
JOIN cand c ON c.sid = e.sid AND c.rid = e.rid
JOIN music ms ON ms.id = e.sid JOIN music mr ON mr.id = e.rid
JOIN anime_music sa ON sa.music_id = ms.id AND sa.anime_id = c.anime_id
JOIN anime_music ra ON ra.music_id = mr.id AND ra.anime_id = c.anime_id
JOIN anime a ON a.mal_id = c.anime_id
ORDER BY ms.id, mr.id;

ROLLBACK;
