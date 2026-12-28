/**
 * Cache of the landing's catalog pool.
 *
 * @module domains/search/services/welcome/cache
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheTtl } from '@lib/cache/config'
import type { WelcomePool } from '@search/types'

export const welcomeCache = defineCache<WelcomePool>({
  prefix: 'search:welcome',
  version: 'welcome',
  ttl: CacheTtl.Long,
})
