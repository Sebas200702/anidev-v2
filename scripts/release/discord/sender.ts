/**
 * Executes the webhook as multipart, with bounded retries.
 *
 * @module release/discord/sender
 * @remarks Errors never carry the URL: a fetch error can contain it, so only
 * its name is reported.
 */
import { describeFailure } from '@scripts/release/discord/failure'
import type { WebhookPayload } from '@scripts/release/discord/types'

/** Retries after the first attempt, for 429 and 5xx. */
const MAX_RETRIES = 3
const MAX_WAIT_MS = 30_000
const BACKOFF_MS = 1000
const TIMEOUT_MS = 30_000

export interface Announcement {
  payload: WebhookPayload
  file: Buffer
  filename: string
}

export interface SenderDeps {
  fetch: typeof fetch
  sleep: (ms: number) => Promise<unknown>
}

const toForm = ({ payload, file, filename }: Announcement): FormData => {
  const form = new FormData()
  form.set('payload_json', JSON.stringify(payload))
  const blob = new Blob([new Uint8Array(file)], { type: 'image/png' })
  form.set('files[0]', blob, filename)
  return form
}

/** `retry_after` seconds of a 429, else a growing pause. */
const waitFor = async (response: Response, attempt: number) => {
  const body: unknown =
    response.status === 429 ? await response.json().catch(() => null) : null
  const seconds = Number(
    (body as { retry_after?: unknown } | null)?.retry_after ??
      response.headers.get('retry-after') ??
      Number.NaN
  )
  const ms = seconds > 0 ? seconds * 1000 : BACKOFF_MS * (attempt + 1)
  return Math.min(Math.ceil(ms), MAX_WAIT_MS)
}

/** Sends the announcement; throws with a safe message when it cannot. */
export const sendAnnouncement = async (
  webhook: URL,
  announcement: Announcement,
  { fetch, sleep }: SenderDeps
): Promise<void> => {
  const url = new URL(webhook)
  url.searchParams.set('wait', 'true')
  url.searchParams.set('with_components', 'true')
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(url, {
      method: 'POST',
      body: toForm(announcement),
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }).catch((error: unknown) => {
      const name = error instanceof Error ? error.name : 'unknown error'
      throw new Error(`Discord request failed (${name})`)
    })
    if (response.ok) return
    const retryable = response.status === 429 || response.status >= 500
    if (!retryable || attempt >= MAX_RETRIES) {
      throw new Error(await describeFailure(webhook, response))
    }
    await sleep(await waitFor(response, attempt))
  }
}
