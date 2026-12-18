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
import {
  canSyncProgress,
  markUnauthorized,
} from '../../episode/progress/auth-state'
import { MANGA_PROGRESS_ENDPOINT, MANGA_SYNC_INTERVAL_MS } from '../constants'
import type { MangaProgressRecord } from './types'

/** Collaborators, replaced in tests. */
export interface MangaSyncDeps {
  fetchImpl?: (input: string, init?: RequestInit) => Promise<Response>
  canSync?: () => boolean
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
  const canSync = deps.canSync ?? canSyncProgress
  const interval = deps.intervalMs ?? MANGA_SYNC_INTERVAL_MS
  let lastSentAt = Number.NEGATIVE_INFINITY
  let unsent: MangaProgressRecord | null = null

  const put = (record: MangaProgressRecord, keepalive: boolean): void => {
    lastSentAt = record.updatedAt
    unsent = null
    void send(MANGA_PROGRESS_ENDPOINT, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      keepalive,
      body: toBody(record),
    })
      .then((response) => {
        if (response.status === 401) markUnauthorized()
      })
      .catch(() => {})
  }

  return {
    record(record) {
      if (!canSync()) return
      if (record.updatedAt - lastSentAt < interval) {
        unsent = record
        return
      }
      put(record, false)
    },
    flush() {
      if (unsent && canSync()) put(unsent, true)
    },
  }
}
