/**
 * Uploads one batch: `sendBeacon` on page exit, keepalive `fetch` otherwise.
 *
 * @module domains/player/scene-contribute/send-batch
 */
import { countBatch, note, noteError, patch } from './diagnostics'
import type { SceneBatch } from './types'

export const BATCH_URL = '/api/scene/contribute/batch'

/** Transport collaborators, replaced in tests. */
export interface SendDeps {
  fetchImpl: typeof fetch
  sendBeacon?: (url: string, body: Blob) => boolean
}

/**
 * `fetch` resolved at call time, so a later wrapper or polyfill of
 * `window.fetch` (DevTools, monitoring) sees the contributor's requests too.
 */
export const globalFetch: typeof fetch = (input, init) =>
  globalThis.fetch(input, init)

/** Fire-and-forget; never throws. */
export const sendBatch = (
  token: string,
  batch: SceneBatch,
  deps: SendDeps,
  isPageExit: boolean
): void => {
  try {
    const body = JSON.stringify({ token, ...batch })
    countBatch('sent')
    if (isPageExit && deps.sendBeacon) {
      const queued = deps.sendBeacon(
        BATCH_URL,
        new Blob([body], { type: 'application/json' })
      )
      note('batch-beacon', { queued, bytes: body.length })
      return
    }
    note('batch-fetch', { bytes: body.length })
    void deps
      .fetchImpl(BATCH_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
        keepalive: true,
      })
      .then((res) => {
        patch({ lastStatus: res.status })
        note('batch-status', res.status)
      })
      .catch((error) => noteError('batch-fetch', error))
  } catch (error) {
    // Contribution is best effort and must never reach playback.
    noteError('send-batch', error)
  }
}
