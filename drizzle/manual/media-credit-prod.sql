-- media_credit: the attribution of artist and staff pictures.
-- Same statements as the media_credit migration; safe to run twice. Run it
-- with psql before deploying the app that reads the columns. Each table is
-- locked in its own short transaction: a run that hits lock_timeout is simply
-- run again. The media_revision triggers already ignore these columns.
-- Undo: media-credit-undo.sql.

BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE artist_media
  ADD COLUMN IF NOT EXISTS license text,
  ADD COLUMN IF NOT EXISTS license_url text,
  ADD COLUMN IF NOT EXISTS author text,
  ADD COLUMN IF NOT EXISTS file_page_url text;
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE staff_media
  ADD COLUMN IF NOT EXISTS license text,
  ADD COLUMN IF NOT EXISTS license_url text,
  ADD COLUMN IF NOT EXISTS author text,
  ADD COLUMN IF NOT EXISTS file_page_url text;
COMMIT;
