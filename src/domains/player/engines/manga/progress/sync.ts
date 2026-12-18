/**
 * Sends the reading progress to the account.
 *
 * @module domains/player/engines/manga/progress/sync
 * @remarks
 * Mirrors the anime recorder: nothing is sent unless the viewer is signed in
 * and the account sync switch is not off; page changes are throttled and the
 * `pagehide` flush sends the latest position with `keepalive`. A 401 latches
 * the sending off until the next page load.
 */
import { currentUserId } from '@player/utils/storage-scope'
import { ensureSession, withSessionRecovery } from '@utils/ensure-session'
import {
  canSyncProgress,
  canUploadProgress,
  markUnauthorized,
} from '../../episode/progress/auth-state'
import { MANGA_PROGRESS_ENDPOINT, MANGA_SYNC_INTERVAL_MS } from '../constants'
import type { MangaProgressRecord } from './types'

/** Collaborators, replaced in tests. */
export interface MangaSyncDeps {
  fetchImpl?: (input: string, init?: RequestInit) => Promise<Response>
  /** May a write start? A visitor passes: the first write creates their guest session. */
  canSync?: () => boolean
  /** May the exit flush send? Needs a session that already exists. */
  canFlush?: () => boolean
  ensureSession?: () => Promise<boolean>
  /** Account on this device right now; a held position only goes to its owner. */
  userId?: () => string | null
  intervalMs?: number
}

/** Account sender of the reading progress. */
export interface MangaProgressSync {
  /** A page changed; sends at most once per interval. */
  record: (record: MangaProgressRecord) => void
  /** The page is going away: sends the latest unsent position. */
  flush: () => void
}

/** Request body of the contract (`updatedAt` is the server's). */
const toBody = ({ updatedAt: _at, ...body }: MangaProgressRecord): string =>
  JSON.stringify(body)

/** Creates the sender of one reader session. */
export const createMangaProgressSync = (
  deps: MangaSyncDeps = {}
): MangaProgressSync => {
  const send = deps.fetchImpl ?? ((url, init) => fetch(url, init))
  const canSync = deps.canSync ?? canUploadProgress
  const canFlush = deps.canFlush ?? deps.canSync ?? canSyncProgress
  const ensure = deps.ensureSession ?? ensureSession
  const interval = deps.intervalMs ?? MANGA_SYNC_INTERVAL_MS
  const userId = deps.userId ?? currentUserId
  let lastSentAt = Number.NEGATIVE_INFINITY
  let unsent: { record: MangaProgressRecord; owner: string | null } | null =
    null

  const sendRecord = (record: MangaProgressRecord, keepalive: boolean) =>
    send(MANGA_PROGRESS_ENDPOINT, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      keepalive,
      body: toBody(record),
    })

  const request = (record: MangaProgressRecord, keepalive: boolean) =>
    // The exit beacon (keepalive) cannot wait for a recovery, so it is sent once.
    (keepalive
      ? sendRecord(record, true)
      : withSessionRecovery(() => sendRecord(record, false))
    ).then((response) => {
      if (response.status === 401) markUnauthorized()
    })

  const put = (record: MangaProgressRecord, keepalive: boolean): void => {
    lastSentAt = record.updatedAt
    unsent = null
    if (keepalive) {
      // The page is closing: no time to create a session, send what is known.
      void request(record, true).catch(() => {})
      return
    }
    void ensure()
      .then((ok) => (ok ? request(record, false) : undefined))
      .catch(() => {})
  }

  return {
    record(record) {
      if (!canSync()) return
      if (record.updatedAt - lastSentAt < interval) {
        unsent = { record, owner: userId() }
        return
      }
      put(record, false)
    },
    flush() {
      if (!unsent) return
      // A position held for account A is dropped if B is signed in by now.
      if (unsent.owner !== userId()) {
        unsent = null
        return
      }
      if (canFlush()) put(unsent.record, true)
    },
  }
}
