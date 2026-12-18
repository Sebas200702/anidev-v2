/**
 * Sources a track resolved on demand, key `music-src:{musicId}`, kept {@link CacheTtl.Long}.
 *
 * @module domains/music/cache/music-sources/cache
 * @remarks Files are never stored: every play resolves its AnimeThemes sources through the
 * scraper; the page, the `/media` proxy and every range request of a track share this entry.
 */
import { CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { MUSIC_SOURCES_KEY_PREFIX } from '@music/constants'
import type { MusicSource } from '@music/services/music-sources/types'

/** Cache of the non-empty source list of a track. */
export const musicSourcesCache = defineCache<MusicSource[]>({
  prefix: MUSIC_SOURCES_KEY_PREFIX,
  ttl: CacheTtl.Long,
})
