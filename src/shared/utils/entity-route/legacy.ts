/**
 * AniDev v1 entity paths (`/anime/<Title-With-Dashes>_<id>`).
 *
 * @module shared/utils/entity-route/legacy
 * @remarks
 * Search engines still hold these URLs. The trailing id is the one v2 uses,
 * so the page resolves it and 301s to the canonical slug URL.
 */
import { parseEntityId } from './util'

/**
 * Parses a v1 path segment into its entity id.
 *
 * @param segment - Raw single route segment
 * @returns The canonical positive int32 after the last underscore, or
 *   `undefined` when there is none or no title precedes it
 * @example
 * ```ts
 * parseLegacySlugId('Youkai-Watch_19157') // 19157
 * ```
 */
export const parseLegacySlugId = (
  segment: string | undefined
): number | undefined => {
  const separator = segment?.lastIndexOf('_') ?? -1
  if (separator < 1) return undefined
  return parseEntityId(segment?.slice(separator + 1))
}
