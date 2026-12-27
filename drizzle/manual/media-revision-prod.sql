-- media_revision: which entities had pictures replaced or removed.
-- Same statements as the media_revision migration, safe to run twice.
-- Undo: media-revision-undo.sql.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE IF NOT EXISTS media_revision (
  entity_type text NOT NULL,
  entity_id integer NOT NULL,
  revision bigint NOT NULL,
  changed_at timestamptz DEFAULT now() NOT NULL,
  xid xid8 NOT NULL,
  CONSTRAINT media_revision_entity_type_entity_id_pk
    PRIMARY KEY (entity_type, entity_id)
);
CREATE INDEX IF NOT EXISTS media_revision_xid_idx
  ON media_revision USING btree (xid);

-- TG_ARGV: entity type of the /media URL, entity column of the table.
-- SECURITY DEFINER: a writer of pictures needs no grant on media_revision.
CREATE OR REPLACE FUNCTION media_revision_track() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  col text := TG_ARGV[1];
  -- Columns no served picture depends on.
  ignored constant text[] :=
    '{width,height,license,license_url,author,file_page_url}';
  ids integer[];
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Only entities that already had pictures: more rows than just written.
    EXECUTE format(
      'SELECT array_agg(n.id) FROM
         (SELECT %1$I AS id, count(*) AS c FROM new_rows GROUP BY %1$I) n
       WHERE EXISTS (SELECT 1 FROM %2$I.%3$I t WHERE t.%1$I = n.id OFFSET n.c)',
      col, TG_TABLE_SCHEMA, TG_TABLE_NAME) INTO ids;
  ELSIF TG_OP = 'UPDATE' THEN
    EXECUTE format(
      'SELECT array_agg(DISTINCT e.id) FROM old_rows o
       JOIN new_rows n ON n.id = o.id
       CROSS JOIN LATERAL (VALUES (o.%1$I), (n.%1$I)) e(id)
       WHERE to_jsonb(o) - $1 IS DISTINCT FROM to_jsonb(n) - $1',
      col) INTO ids USING ignored;
  ELSIF TG_OP = 'DELETE' THEN
    EXECUTE format('SELECT array_agg(DISTINCT %I) FROM old_rows', col)
      INTO ids;
  ELSE
    EXECUTE format('SELECT array_agg(DISTINCT %I) FROM %I.%I',
      col, TG_TABLE_SCHEMA, TG_TABLE_NAME) INTO ids;
  END IF;

  IF ids IS NOT NULL THEN
    INSERT INTO media_revision AS r
      (entity_type, entity_id, revision, changed_at, xid)
    SELECT TG_ARGV[0], u.id,
      (extract(epoch FROM clock_timestamp()) * 1000)::bigint,
      clock_timestamp(), pg_current_xact_id()
    FROM unnest(ids) AS u(id)
    ORDER BY u.id
    ON CONFLICT (entity_type, entity_id) DO UPDATE SET
      revision = greatest(r.revision + 1, excluded.revision),
      changed_at = excluded.changed_at,
      xid = excluded.xid;
  END IF;
  RETURN NULL;
END $$;

DO $$
DECLARE
  t record;
BEGIN
  FOR t IN SELECT * FROM (VALUES
    ('anime_media', 'anime', 'anime_id'),
    ('artist_media', 'artist', 'artist_id'),
    ('character_media', 'character', 'character_id'),
    ('episode_media', 'episode', 'episode_id'),
    ('magazine_media', 'magazine', 'magazine_id'),
    ('manga_media', 'manga', 'manga_id'),
    ('producer_media', 'studio', 'producer_id'),
    ('staff_media', 'staff', 'staff_id')
  ) AS v(tbl, entity, col)
  LOOP
    EXECUTE format('CREATE OR REPLACE TRIGGER media_revision_insert
      AFTER INSERT ON %I REFERENCING NEW TABLE AS new_rows
      FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track(%L, %L)',
      t.tbl, t.entity, t.col);
    EXECUTE format('CREATE OR REPLACE TRIGGER media_revision_update
      AFTER UPDATE ON %I REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
      FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track(%L, %L)',
      t.tbl, t.entity, t.col);
    EXECUTE format('CREATE OR REPLACE TRIGGER media_revision_delete
      AFTER DELETE ON %I REFERENCING OLD TABLE AS old_rows
      FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track(%L, %L)',
      t.tbl, t.entity, t.col);
    EXECUTE format('CREATE OR REPLACE TRIGGER media_revision_truncate
      BEFORE TRUNCATE ON %I
      FOR EACH STATEMENT EXECUTE FUNCTION media_revision_track(%L, %L)',
      t.tbl, t.entity, t.col);
  END LOOP;
END $$;

COMMIT;
