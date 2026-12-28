-- Unsafe artwork of anime 30831 (production). Run by hand with psql, after the
-- app that blocks these files is deployed (it hides them either way).
-- Do not open the files.
--
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f redesign-unsafe-artwork-prod.sql
--
-- The SELECT must show exactly 3 rows and DELETE must report 3. The hashes of
-- these rows (anime_media_hash) go with them, ON DELETE CASCADE. If the scraper
-- stores a file again, the app's block list still keeps it hidden.
--
-- After it: purge /media/anime/30831/clearart* on Cloudflare (only those
-- paths); tagged copies were cached for a year. The server's own disk copies
-- are no longer reachable.

BEGIN;

SELECT id, anime_id, media_type, src FROM anime_media
WHERE src IN (
  'https://artworks.thetvdb.com/banners/v4/series/303867/clearart/611c130a727cb.png',
  'https://artworks.thetvdb.com/banners/v4/series/303867/clearart/611c130d7d6e0.png',
  'https://artworks.thetvdb.com/banners/v4/series/303867/clearart/611c1311add8c.png'
);

DELETE FROM anime_media
WHERE src IN (
  'https://artworks.thetvdb.com/banners/v4/series/303867/clearart/611c130a727cb.png',
  'https://artworks.thetvdb.com/banners/v4/series/303867/clearart/611c130d7d6e0.png',
  'https://artworks.thetvdb.com/banners/v4/series/303867/clearart/611c1311add8c.png'
);

COMMIT;
