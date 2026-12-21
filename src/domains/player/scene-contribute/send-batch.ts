/**
 * Uploads one batch: `sendBeacon` on page exit, keepalive `fetch` otherwise.
 *
 * @module domains/player/scene-contribute/send-batch
 */
import type { SceneBatch } from './types'

export const BATCH_URL = '/api/scene/contribute/batch'

/** Transport collaborators, replaced in tests. */
export interface SendDeps {
  fetchImpl: typeof fetch
  sendBeacon?: (url: string, body: Blob) => boolean
}

/** Fire-and-forget; never throws. */
export const sendBatch = (
  token: string,
  batch: SceneBatch,
  deps: SendDeps,
  isPageExit: boolean
): void => {
  try {
    const body = JSON.stringify({ token, ...batch })
    if (isPageExit && deps.sendBeacon) {
      deps.sendBeacon(BATCH_URL, new Blob([body], { type: 'application/json' }))
      return
    }
    void deps
      .fetchImpl(BATCH_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
        keepalive: true,
      })
      .catch(() => undefined)
  } catch {
    // Contribution is best effort and must never reach playback.
  }
}
