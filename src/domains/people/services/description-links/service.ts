/**
 * Resolves the catalog links of a description to AniDev pages.
 *
 * @module domains/people/services/description-links/service
 * @remarks
 * Runs in the page container (never in a component). A text with no
 * recognized links costs nothing: no query, no cache entry. Otherwise one
 * batched lookup per entity kind runs and the result is cached per description
 * (`scope`) and ref set for `CacheTtl.Long`, with a stale copy kept for outages.
 * Resolution is an enhancement, so a failure degrades to external links
 * instead of failing the page.
 */
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { stableStringify } from '@lib/cache/stable-stringify'
import { buildCatalogHref } from '@utils/entity-route'
import { logger } from '@utils/logger-util'
import {
  collectLinkRefs,
  linkRefKey,
  parseRichText,
  type ResolvedLinks,
} from '@utils/rich-text'
import { createHash } from 'node:crypto'
import { MAX_DESCRIPTION_LINK_REFS } from '@people/constants'
import { buildCharacterHref, buildPersonHref } from '@people/utils/people-href'
import { descriptionLinksRepository } from '@people/repositories/description-links'
import { withDescriptionLinksCache } from './cache'
import type { LinkTargetRow } from '@people/repositories/description-links'

const hrefOf = ({ kind, id, name }: LinkTargetRow): string => {
  if (kind === 'character') return buildCharacterHref({ malId: id, name })
  if (kind === 'staff') return buildPersonHref({ malId: id, name })
  return buildCatalogHref(kind, id, name)
}

/** Coordinates the cached link resolution of descriptions. */
export const descriptionLinksService = {
  /**
   * Resolves the links of one description.
   *
   * @param scope - Owner of the text, e.g. `character:422` (cache key part)
   * @param text - The raw description
   * @returns Internal paths by `linkRefKey`; `{}` when there is nothing to
   * resolve or the lookup failed with no cached copy
   */
  async resolve(scope: string, text: string): Promise<ResolvedLinks> {
    const refs = collectLinkRefs(parseRichText(text)).slice(
      0,
      MAX_DESCRIPTION_LINK_REFS
    )
    if (refs.length === 0) return {}
    const digest = createHash('sha1')
      .update(
        stableStringify(refs.map(linkRefKey).sort((a, b) => a.localeCompare(b)))
      )
      .digest('hex')
      .slice(0, 16)
    try {
      const { value } = await withDescriptionLinksCache(
        `${CacheKeyPrefix.RichTextLinks}:${scope}:${digest}`,
        CacheTtl.Long,
        async () => {
          const rows = await descriptionLinksRepository.resolveRefs(refs)
          const links: Record<string, string> = {}
          for (const row of rows) {
            const key = linkRefKey({
              provider: row.provider,
              kind: row.kind,
              id: row.refId.toLowerCase(),
            })
            links[key] ??= hrefOf(row)
          }
          return links
        }
      )
      return value
    } catch (error) {
      logger.warn({ error, scope }, '[DESCRIPTION_LINKS] resolution failed')
      return {}
    }
  },
}
