/**
 * Data access for the entity sitemap segments.
 *
 * @module domains/seo/repositories/sitemap-entities/repository
 */
import { createKeysetSource, createListSource } from './source'
import {
  artistFrom,
  characterKeyset,
  magazineFrom,
  mangaKeyset,
  musicKeyset,
  staffKeyset,
  studioFrom,
} from './sources'

/** One keyset (large) or list (small) source per family in the sitemap. */
export const sitemapEntitiesRepository = {
  manga: createKeysetSource('MANGA', mangaKeyset),
  character: createKeysetSource('CHARACTER', characterKeyset),
  staff: createKeysetSource('STAFF', staffKeyset),
  music: createKeysetSource('MUSIC', musicKeyset),
  studio: createListSource('STUDIO', studioFrom()),
  magazine: createListSource('MAGAZINE', magazineFrom()),
  artist: createListSource('ARTIST', artistFrom),
}
