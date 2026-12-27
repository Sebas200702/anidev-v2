-- Undo of media-revision-prod.sql, safe to run twice; run it with psql outside
-- any transaction. The app drops its revisions within 5 minutes of the first
-- block: write no pictures in that time, or raise MEDIA_REVISION
-- (src/shared/utils/media-revision.ts) afterwards.
BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE OR REPLACE FUNCTION media_revision_track() RETURNS trigger
LANGUAGE plpgsql AS $$ BEGIN RETURN NULL; END $$;
DROP FUNCTION IF EXISTS media_revision_compact();
DROP TABLE IF EXISTS media_revision;
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
DROP TRIGGER IF EXISTS media_revision_insert ON anime_media;
DROP TRIGGER IF EXISTS media_revision_update ON anime_media;
DROP TRIGGER IF EXISTS media_revision_delete ON anime_media;
DROP TRIGGER IF EXISTS media_revision_truncate ON anime_media;
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
DROP TRIGGER IF EXISTS media_revision_insert ON artist_media;
DROP TRIGGER IF EXISTS media_revision_update ON artist_media;
DROP TRIGGER IF EXISTS media_revision_delete ON artist_media;
DROP TRIGGER IF EXISTS media_revision_truncate ON artist_media;
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
DROP TRIGGER IF EXISTS media_revision_insert ON character_media;
DROP TRIGGER IF EXISTS media_revision_update ON character_media;
DROP TRIGGER IF EXISTS media_revision_delete ON character_media;
DROP TRIGGER IF EXISTS media_revision_truncate ON character_media;
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
DROP TRIGGER IF EXISTS media_revision_insert ON episode_media;
DROP TRIGGER IF EXISTS media_revision_update ON episode_media;
DROP TRIGGER IF EXISTS media_revision_delete ON episode_media;
DROP TRIGGER IF EXISTS media_revision_truncate ON episode_media;
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
DROP TRIGGER IF EXISTS media_revision_insert ON magazine_media;
DROP TRIGGER IF EXISTS media_revision_update ON magazine_media;
DROP TRIGGER IF EXISTS media_revision_delete ON magazine_media;
DROP TRIGGER IF EXISTS media_revision_truncate ON magazine_media;
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
DROP TRIGGER IF EXISTS media_revision_insert ON manga_media;
DROP TRIGGER IF EXISTS media_revision_update ON manga_media;
DROP TRIGGER IF EXISTS media_revision_delete ON manga_media;
DROP TRIGGER IF EXISTS media_revision_truncate ON manga_media;
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
DROP TRIGGER IF EXISTS media_revision_insert ON producer_media;
DROP TRIGGER IF EXISTS media_revision_update ON producer_media;
DROP TRIGGER IF EXISTS media_revision_delete ON producer_media;
DROP TRIGGER IF EXISTS media_revision_truncate ON producer_media;
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
DROP TRIGGER IF EXISTS media_revision_insert ON staff_media;
DROP TRIGGER IF EXISTS media_revision_update ON staff_media;
DROP TRIGGER IF EXISTS media_revision_delete ON staff_media;
DROP TRIGGER IF EXISTS media_revision_truncate ON staff_media;
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
DROP TRIGGER IF EXISTS media_revision_insert ON manga_volume_info;
DROP TRIGGER IF EXISTS media_revision_update ON manga_volume_info;
DROP TRIGGER IF EXISTS media_revision_delete ON manga_volume_info;
DROP TRIGGER IF EXISTS media_revision_truncate ON manga_volume_info;
COMMIT;

DROP FUNCTION IF EXISTS media_revision_track();
