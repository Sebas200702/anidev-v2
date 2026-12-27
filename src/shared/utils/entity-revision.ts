/**
 * The picture revision of each entity, and the `/media` URLs that carry it.
 *
 * @module shared/utils/entity-revision
 * @remarks
 * An entity whose pictures were written has its own number in
 * `media_revision`; every other one shares the baseline of the install. `e=<number>` in a URL therefore
 * changes exactly when the picture at that URL may have, which lets `/media`
 * keep it a year. Until a registry is loaded (the browser never loads one)
 * URLs carry no `e` and stay on the short lifetime.
 */

/** Entity types whose picture tables have the triggers; songs have none. */
const REVISED = 'anime|artist|character|episode|magazine|manga|staff|studio'
const PICTURE_PATH = new RegExp(`^/media/(${REVISED})/(\\d+)/`)

/** A stamped URL inside any text: path, query up to `r=`, and its `e=`. */
const STAMPED_URL = new RegExp(
  `(/media/(?:${REVISED})/\\d+/[^"'\\\\\\s?]*\\?(?:[^"'\\\\\\s]*?&)?r=\\d+)(?:&e=[0-9a-z]+)?(?![0-9a-z])`,
  'g'
)

export interface EntityRevisionRow {
  entityType: string
  entityId: number
  revision: number
}

/** Own numbers per entity type; a map of numbers holds a whole catalog. */
let own = new Map<string, Map<number, number>>()
let baseline: number | undefined

const ownOf = (entityType: string): Map<number, number> => {
  const known = own.get(entityType) ?? new Map<number, number>()
  own.set(entityType, known)
  return known
}

/**
 * Takes rows read from the registry; a full load replaces what was known.
 *
 * @remarks The `*` row is the baseline. A new one means the registry was
 * installed again: no number read before it is of any use.
 */
export const loadEntityRevisions = (
  rows: EntityRevisionRow[],
  { isFull }: { isFull: boolean }
): void => {
  const installed = rows.find(({ entityType }) => entityType === '*')?.revision
  if (isFull || (installed !== undefined && installed !== baseline)) {
    own = new Map()
    baseline = installed
  }
  for (const { entityType, entityId, revision } of rows) {
    // The baseline read back for an entity is not a number of its own.
    if (entityType === '*' || revision === baseline) continue
    const known = ownOf(entityType)
    known.set(entityId, Math.max(revision, known.get(entityId) ?? 0))
  }
}

export const dropEntityRevisions = (): void => {
  own = new Map()
  baseline = undefined
}

export const isRevisedEntity = (entityType: string): boolean =>
  REVISED.split('|').includes(entityType)

/** The entity's own number; `undefined` when it only has the baseline. */
export const getOwnEntityRevision = (
  entityType: string,
  entityId: number | string
): number | undefined =>
  baseline === undefined
    ? undefined
    : own.get(entityType)?.get(Number(entityId))

/** `undefined` when nothing is loaded or the type has no revisions. */
export const getEntityRevision = (
  entityType: string,
  entityId: number | string
): number | undefined =>
  isRevisedEntity(entityType)
    ? (getOwnEntityRevision(entityType, entityId) ?? baseline)
    : undefined

/** `url` plus `e=`, unless it names one picture (`v=`) or has no revision. */
export const stampEntityRevision = (url: string): string => {
  const match = PICTURE_PATH.exec(url)
  if (!match || /[?&]v=/.test(url)) return url
  const revision = getEntityRevision(match[1], match[2])
  if (revision === undefined) return url
  return `${url}${url.includes('?') ? '&' : '?'}e=${revision.toString(36)}`
}

/** Gives every stamped URL in a cached payload today's revision. */
export const restampMediaUrls = (text: string): string => {
  if (baseline === undefined || !text.includes('/media/')) return text
  return text.replace(STAMPED_URL, (found, base: string) =>
    /[?&]v=/.test(base) ? found : stampEntityRevision(base)
  )
}
