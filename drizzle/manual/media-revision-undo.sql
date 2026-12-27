-- Undo of media-revision-prod.sql. Afterwards raise MEDIA_REVISION
-- (src/shared/utils/media-revision.ts): year-long copies carry old numbers.
BEGIN;
SET LOCAL lock_timeout = '5s';
DROP FUNCTION IF EXISTS media_revision_track() CASCADE;
DROP TABLE IF EXISTS media_revision;
COMMIT;
