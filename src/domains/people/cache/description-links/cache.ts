/**
 * Cache of the description link resolution.
 *
 * @module domains/people/cache/description-links/cache
 */
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import type { ResolvedLinks } from '@utils/rich-text'

/** Links of one description: `<prefix>:<scope>:<digest of its refs>`, a stale copy kept for outages. */
export const descriptionLinksCache = defineCache<
  ResolvedLinks,
  [scope: string, digest: string]
>({
  key: (scope, digest) => `${CacheKeyPrefix.RichTextLinks}:${scope}:${digest}`,
  ttl: CacheTtl.Long,
})
