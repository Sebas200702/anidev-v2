/**
 * Keeps the in-memory picture revisions of this process up to date.
 *
 * @module domains/media/services/entity-revisions/service
 * @remarks
 * One read at start, then about once a minute only what transactions wrote
 * since. While the registry cannot be read (no migration yet, database down)
 * it is left, or becomes, unloaded and pictures use the short lifetime.
 */
import { mediaRevisionRepository } from '@media/repositories/media-revision'
import {
  dropEntityRevisions,
  loadEntityRevisions,
} from '@utils/entity-revision'
import { logger } from '@utils/logger-util'

const REFRESH_MS = 60_000
/** Past this without a successful read the registry is not trusted. */
const STALE_MS = 300_000

let since: string | undefined
let readAt = 0
let timer: ReturnType<typeof setInterval> | undefined

export const refreshEntityRevisions = async (): Promise<void> => {
  try {
    const xmin = await mediaRevisionRepository.readXmin()
    const rows = await mediaRevisionRepository.readSince(since)
    loadEntityRevisions(rows, { isFull: since === undefined })
    since = xmin
    readAt = Date.now()
  } catch (error) {
    logger.warn({ err: error }, 'Picture revisions not refreshed')
    if (Date.now() - readAt < STALE_MS) return
    since = undefined
    dropEntityRevisions()
  }
}

/** Starts the refresh once; returns at once. */
export const ensureEntityRevisions = (): void => {
  if (timer) return
  timer = setInterval(() => void refreshEntityRevisions(), REFRESH_MS)
  timer.unref?.()
  void refreshEntityRevisions()
}

export const resetEntityRevisions = (): void => {
  if (timer) clearInterval(timer)
  timer = undefined
  since = undefined
  readAt = 0
}
