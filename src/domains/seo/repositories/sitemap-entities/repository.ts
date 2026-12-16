/**
 * Data access for the entity sitemap segments.
 *
 * @module domains/seo/repositories/sitemap-entities/repository
 */
import { createEntitySource } from './source'
import {
  artistFrom,
  characterFrom,
  magazineFrom,
  mangaFrom,
  musicFrom,
  staffFrom,
  studioFrom,
} from './sources'

/** One count/page source per entity family listed in the sitemap. */
export const sitemapEntitiesRepository = {
  manga: createEntitySource('MANGA', mangaFrom),
  character: createEntitySource('CHARACTER', characterFrom),
  staff: createEntitySource('STAFF', staffFrom),
  studio: createEntitySource('STUDIO', studioFrom()),
  magazine: createEntitySource('MAGAZINE', magazineFrom()),
  artist: createEntitySource('ARTIST', artistFrom),
  music: createEntitySource('MUSIC', musicFrom),
}
