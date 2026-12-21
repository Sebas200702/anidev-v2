/**
 * Shared JSON POST to the scraper provider service.
 *
 * @module shared/http/provider-post
 * @remarks
 * Used by the streaming, manga and music provider clients. Authenticates with
 * the Bearer `PROVIDER_SERVICE_SECRET`, trims the trailing slash of
 * `PROVIDER_SERVICE_URL` and applies `PROVIDER_SERVICE_TIMEOUT_MS`. Never
 * throws: every failure becomes a result status.
 */
import { env } from '@config/env'
import type {
  ProviderPostFailureReason,
  ProviderPostResult,
} from './provider-post-types'

const DEFAULT_TIMEOUT_MS = 12_000

const toFailureReason = (error: unknown): ProviderPostFailureReason =>
  error instanceof Error &&
  (error.name === 'TimeoutError' || error.name === 'AbortError')
    ? 'timeout'
    : 'network'

/**
 * Posts a JSON body to a provider service path.
 *
 * @param path - Endpoint path, e.g. `/v1/resolve`
 * @param body - JSON-serialisable request body
 * @returns `ok` with the parsed JSON, `not-found` on 404, `disabled` when no
 * service URL is configured, `failed` (with a reason) on anything else,
 * including an unparsable body
 */
export const postProvider = async <T = unknown>(
  path: string,
  body: unknown
): Promise<ProviderPostResult<T>> => {
  const baseUrl = env.PROVIDER_SERVICE_URL
  if (!baseUrl) return { status: 'disabled' }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (env.PROVIDER_SERVICE_SECRET) {
    headers.Authorization = `Bearer ${env.PROVIDER_SERVICE_SECRET}`
  }

  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, '')}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(
        env.PROVIDER_SERVICE_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS
      ),
    })
    if (response.status === 404) return { status: 'not-found' }
    if (!response.ok) {
      return { status: 'failed', reason: `http_${response.status}` }
    }
    return { status: 'ok', data: (await response.json()) as T }
  } catch (error) {
    return { status: 'failed', reason: toFailureReason(error) }
  }
}
