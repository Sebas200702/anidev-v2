/**
 * Whether the revision a URL names is the entity's current one.
 *
 * @module domains/media/services/entity-revisions/confirm
 */
import { mediaRevisionRepository } from '@media/repositories/media-revision'
import { getEntityRevision, loadEntityRevisions } from '@utils/entity-revision'

/** One database check per entity in this window, whatever URLs ask. */
const RECHECK_MS = 5000
const MAX_CHECKED = 10_000
/**
 * Revisions are milliseconds plus a count of changes: one further ahead than
 * this is made up.
 */
const AHEAD_MS = 86_400_000

const checked = new Map<string, number>()

const isDueForCheck = (key: string): boolean => {
  if (Date.now() - (checked.get(key) ?? 0) < RECHECK_MS) return false
  if (checked.size >= MAX_CHECKED) checked.clear()
  checked.set(key, Date.now())
  return true
}

/**
 * @remarks Memory answers for its own number and older ones. A newer number
 * comes from a container that refreshed first, so the database is asked, and
 * what it says is remembered before anything is signed with it.
 * @param onRead - Runs before a read the caller has to pay for
 * @throws Whatever `onRead` rejects with
 */
export const confirmEntityRevision = async (
  entityType: string,
  entityId: number,
  asked: number,
  onRead: () => Promise<unknown>
): Promise<boolean> => {
  const known = getEntityRevision(entityType, entityId)
  if (known === undefined) return false
  if (asked <= known) return asked === known
  if (asked > Date.now() + AHEAD_MS) return false
  if (!isDueForCheck(`${entityType}:${entityId}`)) return false
  await onRead()
  try {
    const revision = await mediaRevisionRepository.readOne(entityType, entityId)
    loadEntityRevisions([{ entityType, entityId, revision }], { isFull: false })
    return asked === revision
  } catch {
    return false
  }
}
