/**
 * Requests to the room API.
 *
 * @module domains/party/session/api
 */
import { withSessionRecovery } from '@utils/ensure-session'

/** An answer of the API, successful or not. */
export interface PartyAnswer<T = unknown> {
  isOk: boolean
  status: number
  data: T | null
  code?: string
  error?: string
  details?: Record<string, unknown>
}

const OFFLINE: PartyAnswer<never> = { isOk: false, status: 0, data: null }

const readAnswer = async <T>(response: Response): Promise<PartyAnswer<T>> => {
  const body = await response.json().catch(() => null)
  return {
    isOk: response.ok,
    status: response.status,
    data: response.ok ? (body?.data ?? null) : null,
    code: body?.code,
    error: body?.error,
    details: body?.meta?.details,
  }
}

/**
 * Sends `body` to `/api/party-rooms${path}`.
 *
 * @remarks Never throws: no connection answers with status `0`.
 */
export const callParty = async <T = unknown>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
  isKeepAlive = false
): Promise<PartyAnswer<T>> => {
  try {
    const response = await withSessionRecovery(() =>
      fetch(`/api/party-rooms${path}`, {
        method,
        credentials: 'same-origin',
        keepalive: isKeepAlive,
        ...(body === undefined
          ? {}
          : {
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body),
            }),
      })
    )
    return await readAnswer<T>(response)
  } catch {
    return OFFLINE
  }
}
