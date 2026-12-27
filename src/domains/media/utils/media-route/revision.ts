/**
 * The entity revision a picture URL names (`e=`).
 *
 * @module domains/media/utils/media-route/revision
 */
import { confirmEntityRevision } from '@media/services/entity-revisions'
import type { SemanticMediaPath } from '@media/types/media-types'

/**
 * The revision a URL names when it is the entity's current one, so bytes read
 * at it or later may be kept a year: a later change gives them another URL.
 *
 * @remarks Only the spelling the server emits counts, so no other URL of the
 * same picture can be stored for a year.
 */
export const readCurrentRevision = async (
  { entityType, entityId }: SemanticMediaPath,
  spelled: string | undefined,
  onRead: () => Promise<unknown>
): Promise<number | undefined> => {
  if (spelled === undefined) return undefined
  const revision = Number.parseInt(spelled, 36)
  if (revision.toString(36) !== spelled) return undefined
  const isCurrent = await confirmEntityRevision(
    entityType,
    entityId,
    revision,
    onRead
  )
  return isCurrent ? revision : undefined
}

/** Never a year for rows read before the revision the URL names. */
export const isReadAt = (
  { revision }: { revision: number },
  named: number | undefined
): boolean => named !== undefined && revision >= named
