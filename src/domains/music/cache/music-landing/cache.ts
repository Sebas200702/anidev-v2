/**
 * Cache of the music landing payload, per season.
 *
 * @module domains/music/cache/music-landing/cache
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheTtl } from '@lib/cache/config'
import type { MusicLanding } from '@music/types'

export const musicLandingCache = defineCache<MusicLanding>({
  prefix: 'music:landing',
  version: 'musicLanding',
  ttl: CacheTtl.Long,
})
