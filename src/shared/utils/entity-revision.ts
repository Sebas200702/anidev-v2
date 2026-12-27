/**
 * The picture revision of each entity, and the `/media` URLs that carry it.
 *
 * @module shared/utils/entity-revision
 * @remarks
 * An entity whose pictures were replaced or removed has a number in
 * `media_revision`; every other one is `0`. `e=<number>` in a URL therefore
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

let revisions: Map<string, number> | undefined

/** Takes rows read from the registry; a full load replaces what was known. */
export const loadEntityRevisions = (
  rows: EntityRevisionRow[],
  { isFull }: { isFull: boolean }
): void => {
  if (isFull || !revisions) revisions = new Map()
  for (const { entityType, entityId, revision } of rows) {
    const key = `${entityType}:${entityId}`
    revisions.set(key, Math.max(revision, revisions.get(key) ?? 0))
  }
}

export const dropEntityRevisions = (): void => {
  revisions = undefined
}

export const isRevisedEntity = (entityType: string): boolean =>
  REVISED.split('|').includes(entityType)

/** `undefined` when nothing is loaded or the type has no revisions. */
export const getEntityRevision = (
  entityType: string,
  entityId: number | string
): number | undefined =>
  revisions && isRevisedEntity(entityType)
    ? (revisions.get(`${entityType}:${entityId}`) ?? 0)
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
  if (!revisions || !text.includes('/media/')) return text
  return text.replace(STAMPED_URL, (found, base: string) =>
    /[?&]v=/.test(base) ? found : stampEntityRevision(base)
  )
}
