/**
 * Sends the Try-it request and summarizes the answer.
 *
 * @module shared/components/api-docs/try-it/send-request
 */
import { prettyJson } from '@shared/content/api-docs/json-tokens'
import { clientText } from '@shared/i18n/translate/client'
import type { TryResult } from './types'

const retryNotice = (header: string | null) => {
  const seconds = Number(header)
  return Number.isFinite(seconds) && seconds > 0
    ? clientText('Rate limited. Try again in {seconds}s.', { seconds })
    : clientText('Rate limited. Wait a moment and try again.')
}

/**
 * Runs a same-origin GET.
 *
 * @param url - Request path, e.g. `/api/anime/1`
 * @param signal - Aborts the request when the user sends another one
 * @param now - Clock, overridable for tests
 * @returns The status, timing, size and body. A network failure resolves with
 *   `status: 0` and a notice; an abort rejects with `AbortError`.
 */
export const sendRequest = async (
  url: string,
  signal: AbortSignal,
  now: () => number = () => performance.now()
): Promise<TryResult> => {
  const started = now()
  try {
    const response = await fetch(url, {
      signal,
      headers: { accept: 'application/json' },
    })
    const text = await response.text()
    const ms = Math.round(now() - started)
    let body = text
    try {
      body = prettyJson(JSON.parse(text))
    } catch {
      // keep the raw text: not every failure answers with JSON
    }
    return {
      status: response.status,
      ok: response.ok,
      ms,
      bytes: new TextEncoder().encode(text).length,
      body,
      notice:
        response.status === 429
          ? retryNotice(response.headers.get('retry-after'))
          : undefined,
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError')
      throw error
    return {
      status: 0,
      ok: false,
      ms: Math.round(now() - started),
      bytes: 0,
      body: '',
      notice: clientText(
        'Network error: the request did not reach the server.'
      ),
    }
  }
}
