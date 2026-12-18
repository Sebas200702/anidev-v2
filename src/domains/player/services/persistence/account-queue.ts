/**
 * The player queue in the account, for "Keep it: On all my devices".
 *
 * @module domains/player/services/persistence/account-queue
 * @remarks
 * Visitors never call the API (`isSignedIn`), and a 401 latches it off. Saves
 * are debounced and the last snapshot wins; failures are ignored because the
 * browser copy keeps working.
 */
import {
  isSignedIn,
  markUnauthorized,
} from '@player/engines/episode/progress/auth-state'
import { parseSnapshot } from './snapshot'
import type { QueueSnapshot } from './snapshot'

const ENDPOINT = '/api/user/queue'
const SAVE_DELAY_MS = 2000

type Fetcher = (url: string, init: RequestInit) => Promise<Response>
const browserFetch: Fetcher = (url, init) => fetch(url, init)

let pending: QueueSnapshot | undefined
let timer: ReturnType<typeof setTimeout> | undefined

/** The account's saved queue, or `undefined` (none, visitor or failure). */
export const fetchAccountQueue = async (
  fetcher: Fetcher = browserFetch
): Promise<QueueSnapshot | undefined> => {
  if (!isSignedIn()) return undefined
  try {
    const response = await fetcher(ENDPOINT, { credentials: 'same-origin' })
    if (response.status === 401) {
      markUnauthorized()
      return undefined
    }
    if (!response.ok) return undefined
    const body = (await response.json()) as {
      data?: { snapshot?: unknown }
    }
    return parseSnapshot(body.data?.snapshot)
  } catch {
    return undefined
  }
}

const send = async (
  snapshot: QueueSnapshot,
  fetcher: Fetcher,
  keepalive: boolean
): Promise<void> => {
  try {
    const response = await fetcher(ENDPOINT, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      keepalive,
      body: JSON.stringify({ snapshot }),
    })
    if (response.status === 401) markUnauthorized()
  } catch {
    // The browser copy keeps the queue.
  }
}

/** Saves `snapshot` once the queue stops changing. */
export const scheduleAccountQueueSave = (
  snapshot: QueueSnapshot,
  fetcher: Fetcher = browserFetch
): void => {
  if (!isSignedIn()) return
  pending = snapshot
  clearTimeout(timer)
  timer = setTimeout(() => {
    const next = pending
    pending = undefined
    if (next) void send(next, fetcher, false)
  }, SAVE_DELAY_MS)
}

/** Sends what is waiting right now (the page is closing). */
export const flushAccountQueue = (fetcher: Fetcher = browserFetch): void => {
  clearTimeout(timer)
  const next = pending
  pending = undefined
  if (next && isSignedIn()) void send(next, fetcher, true)
}
