/**
 * The entity revision a picture URL names (`e=`).
 *
 * @module domains/media/utils/media-route/revision
 */
import { confirmEntityRevision } from '@media/services/entity-revisions'
import type { SemanticMediaPath } from '@media/types/media-types'

/**
 * Whether the URL names the entity's current revision, so what it serves may
 * be kept a year: a later change to those pictures gives them another URL.
 */
export const isCurrentRevision = async (
  { entityType, entityId }: SemanticMediaPath,
  revision: string | undefined,
  onRead: () => Promise<unknown>
): Promise<boolean> =>
  revision !== undefined &&
  (await confirmEntityRevision(
    entityType,
    entityId,
    Number.parseInt(revision, 36),
    onRead
  ))
