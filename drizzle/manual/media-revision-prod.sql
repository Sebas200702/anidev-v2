-- media_revision: which entities had pictures replaced or removed.
-- Same statements as the media_revision migration. Run it with psql outside
-- any transaction: each table is locked in its own short one, and a run that
-- hits lock_timeout is simply run again. The app uses no revision until the
-- last block, which checks every trigger and writes the baseline.
-- Undo: media-revision-undo.sql.
BEGIN;
SET LOCAL lock_timeout = '5s';

-- Append only: writers never update a row another writer may hold.
CREATE TABLE IF NOT EXISTS media_revision (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entity_type text NOT NULL,
  entity_id integer NOT NULL,
  revision bigint NOT NULL,
  weight bigint DEFAULT 1 NOT NULL,
  changed_at timestamptz DEFAULT now() NOT NULL,
  xid xid8 DEFAULT pg_current_xact_id() NOT NULL
);
CREATE INDEX IF NOT EXISTS media_revision_entity_idx
  ON media_revision USING btree (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS media_revision_xid_idx
  ON media_revision USING btree (xid);

-- TG_ARGV: entity type of the /media URL and entity column of the table; for
-- a table that is not only pictures, also its picture column and the columns
-- that place it. SECURITY DEFINER: writers need no grant on media_revision.
CREATE OR REPLACE FUNCTION media_revision_track() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  col text := TG_ARGV[1];
  -- Columns of a picture table no served picture depends on.
  ignored constant text[] :=
    '{width,height,license,license_url,author,file_page_url}';
  has_picture text := 'true';
  ids integer[];
BEGIN
  IF TG_NARGS > 2 THEN
    has_picture := format('%I IS NOT NULL', TG_ARGV[2]);
  END IF;
  IF TG_OP = 'INSERT' THEN
    EXECUTE format('SELECT array_agg(DISTINCT %I) FROM new_rows WHERE %s',
      col, has_picture) INTO ids;
  ELSIF TG_OP = 'DELETE' THEN
    EXECUTE format('SELECT array_agg(DISTINCT %I) FROM old_rows WHERE %s',
      col, has_picture) INTO ids;
  ELSIF TG_OP = 'TRUNCATE' THEN
    EXECUTE format('SELECT array_agg(DISTINCT %I) FROM %I.%I WHERE %s',
      col, TG_TABLE_SCHEMA, TG_TABLE_NAME, has_picture) INTO ids;
  ELSE
    EXECUTE format(
      'SELECT array_agg(DISTINCT e.id) FROM old_rows o
       JOIN new_rows n ON n.id = o.id
       CROSS JOIN LATERAL (VALUES (o.%1$I), (n.%1$I)) e(id)
       WHERE %2$s',
      col,
      CASE WHEN TG_NARGS > 2 THEN format(
        '(o.%1$I, o.%2$I, o.%3$I) IS DISTINCT FROM (n.%1$I, n.%2$I, n.%3$I)
         AND coalesce(o.%2$I, n.%2$I) IS NOT NULL',
        col, TG_ARGV[2], TG_ARGV[3])
      ELSE 'to_jsonb(o) - $1 IS DISTINCT FROM to_jsonb(n) - $1' END)
    INTO ids USING ignored;
  END IF;

  INSERT INTO media_revision (entity_type, entity_id, revision, changed_at)
  SELECT TG_ARGV[0], u.id,
    (extract(epoch FROM clock_timestamp()) * 1000)::bigint, clock_timestamp()
  FROM unnest(ids) AS u(id);
  RETURN NULL;
END $$;

-- The revision of an entity is max(revision) + sum(weight): every committed
-- entry raises it, whatever order writers commit in. Merging the rows of an
-- entity into one keeps that number. Returns the rows merged away.
CREATE OR REPLACE FUNCTION media_revision_compact() RETURNS bigint
LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
DECLARE
  merged bigint;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('media_revision_compact'));
  WITH gone AS (
    DELETE FROM media_revision r WHERE EXISTS (
      SELECT 1 FROM media_revision o WHERE o.entity_type = r.entity_type
        AND o.entity_id = r.entity_id AND o.id <> r.id)
    RETURNING *
  ), kept AS (
    INSERT INTO media_revision
      (entity_type, entity_id, revision, weight, changed_at)
    SELECT entity_type, entity_id, max(revision), sum(weight), max(changed_at)
    FROM gone GROUP BY entity_type, entity_id
  )
  SELECT count(*) INTO merged FROM gone;
  RETURN merged;
END $$;
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE OR REPLACE TRIGGER media_revision_insert
  AFTER INSERT ON anime_media
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('anime', 'anime_id');
CREATE OR REPLACE TRIGGER media_revision_update
  AFTER UPDATE ON anime_media
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('anime', 'anime_id');
CREATE OR REPLACE TRIGGER media_revision_delete
  AFTER DELETE ON anime_media
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('anime', 'anime_id');
CREATE OR REPLACE TRIGGER media_revision_truncate
  BEFORE TRUNCATE ON anime_media
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('anime', 'anime_id');
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE OR REPLACE TRIGGER media_revision_insert
  AFTER INSERT ON artist_media
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('artist', 'artist_id');
CREATE OR REPLACE TRIGGER media_revision_update
  AFTER UPDATE ON artist_media
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('artist', 'artist_id');
CREATE OR REPLACE TRIGGER media_revision_delete
  AFTER DELETE ON artist_media
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('artist', 'artist_id');
CREATE OR REPLACE TRIGGER media_revision_truncate
  BEFORE TRUNCATE ON artist_media
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('artist', 'artist_id');
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE OR REPLACE TRIGGER media_revision_insert
  AFTER INSERT ON character_media
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('character', 'character_id');
CREATE OR REPLACE TRIGGER media_revision_update
  AFTER UPDATE ON character_media
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('character', 'character_id');
CREATE OR REPLACE TRIGGER media_revision_delete
  AFTER DELETE ON character_media
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('character', 'character_id');
CREATE OR REPLACE TRIGGER media_revision_truncate
  BEFORE TRUNCATE ON character_media
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('character', 'character_id');
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE OR REPLACE TRIGGER media_revision_insert
  AFTER INSERT ON episode_media
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('episode', 'episode_id');
CREATE OR REPLACE TRIGGER media_revision_update
  AFTER UPDATE ON episode_media
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('episode', 'episode_id');
CREATE OR REPLACE TRIGGER media_revision_delete
  AFTER DELETE ON episode_media
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('episode', 'episode_id');
CREATE OR REPLACE TRIGGER media_revision_truncate
  BEFORE TRUNCATE ON episode_media
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('episode', 'episode_id');
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE OR REPLACE TRIGGER media_revision_insert
  AFTER INSERT ON magazine_media
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('magazine', 'magazine_id');
CREATE OR REPLACE TRIGGER media_revision_update
  AFTER UPDATE ON magazine_media
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('magazine', 'magazine_id');
CREATE OR REPLACE TRIGGER media_revision_delete
  AFTER DELETE ON magazine_media
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('magazine', 'magazine_id');
CREATE OR REPLACE TRIGGER media_revision_truncate
  BEFORE TRUNCATE ON magazine_media
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('magazine', 'magazine_id');
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE OR REPLACE TRIGGER media_revision_insert
  AFTER INSERT ON manga_media
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('manga', 'manga_id');
CREATE OR REPLACE TRIGGER media_revision_update
  AFTER UPDATE ON manga_media
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('manga', 'manga_id');
CREATE OR REPLACE TRIGGER media_revision_delete
  AFTER DELETE ON manga_media
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('manga', 'manga_id');
CREATE OR REPLACE TRIGGER media_revision_truncate
  BEFORE TRUNCATE ON manga_media
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('manga', 'manga_id');
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE OR REPLACE TRIGGER media_revision_insert
  AFTER INSERT ON producer_media
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('studio', 'producer_id');
CREATE OR REPLACE TRIGGER media_revision_update
  AFTER UPDATE ON producer_media
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('studio', 'producer_id');
CREATE OR REPLACE TRIGGER media_revision_delete
  AFTER DELETE ON producer_media
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('studio', 'producer_id');
CREATE OR REPLACE TRIGGER media_revision_truncate
  BEFORE TRUNCATE ON producer_media
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('studio', 'producer_id');
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE OR REPLACE TRIGGER media_revision_insert
  AFTER INSERT ON staff_media
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('staff', 'staff_id');
CREATE OR REPLACE TRIGGER media_revision_update
  AFTER UPDATE ON staff_media
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('staff', 'staff_id');
CREATE OR REPLACE TRIGGER media_revision_delete
  AFTER DELETE ON staff_media
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('staff', 'staff_id');
CREATE OR REPLACE TRIGGER media_revision_truncate
  BEFORE TRUNCATE ON staff_media
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('staff', 'staff_id');
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE OR REPLACE TRIGGER media_revision_insert
  AFTER INSERT ON manga_volume_info
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('manga', 'manga_id', 'cover_url', 'volume');
CREATE OR REPLACE TRIGGER media_revision_update
  AFTER UPDATE ON manga_volume_info
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('manga', 'manga_id', 'cover_url', 'volume');
CREATE OR REPLACE TRIGGER media_revision_delete
  AFTER DELETE ON manga_volume_info
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('manga', 'manga_id', 'cover_url', 'volume');
CREATE OR REPLACE TRIGGER media_revision_truncate
  BEFORE TRUNCATE ON manga_volume_info
  FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track('manga', 'manga_id', 'cover_url', 'volume');
COMMIT;

-- Last: revisions start at a number no earlier install used, and only once
-- every table is tracked.
DO $$
BEGIN
  IF (SELECT count(*) FROM pg_trigger
      WHERE tgfoid = 'media_revision_track()'::regprocedure) < 36 THEN
    RAISE EXCEPTION 'media_revision: triggers missing, run this file again';
  END IF;
  INSERT INTO media_revision (entity_type, entity_id, revision)
  SELECT '*', 0, (extract(epoch FROM clock_timestamp()) * 1000)::bigint
  WHERE NOT EXISTS (SELECT 1 FROM media_revision WHERE entity_type = '*');
END $$;
