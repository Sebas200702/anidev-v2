-- Undo of media-credit-prod.sql, safe to run twice. Deploy the previous app
-- first: the newer one reads these columns. The stored attribution is lost.

BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE artist_media
  DROP COLUMN IF EXISTS license,
  DROP COLUMN IF EXISTS license_url,
  DROP COLUMN IF EXISTS author,
  DROP COLUMN IF EXISTS file_page_url;
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE staff_media
  DROP COLUMN IF EXISTS license,
  DROP COLUMN IF EXISTS license_url,
  DROP COLUMN IF EXISTS author,
  DROP COLUMN IF EXISTS file_page_url;
COMMIT;
