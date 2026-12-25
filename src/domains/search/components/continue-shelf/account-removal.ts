/**
 * The account side of a removal and of its undo.
 *
 * @module domains/search/components/continue-shelf/account-removal
 */
import type { ContinueFetch } from './account'
import { CONTINUE_ENDPOINT } from './constants'

const send = async (
  fetchImpl: ContinueFetch,
  method: 'DELETE' | 'PUT',
  query: string
): Promise<Response> => {
  const response = await fetchImpl(`${CONTINUE_ENDPOINT}?${query}`, {
    method,
    credentials: 'same-origin',
  })
  if (!response.ok) throw new Error(`continue ${method} ${response.status}`)
  return response
}

/**
 * `DELETE /api/user/continue`.
 *
 * @returns The removal date the account had before, if any
 * @throws When the account did not accept it
 */
export const dismissInAccount = async (
  fetchImpl: ContinueFetch,
  kind: 'anime' | 'manga',
  id: number
): Promise<string | null> => {
  const response = await send(fetchImpl, 'DELETE', `kind=${kind}&id=${id}`)
  const body = (await response.json().catch(() => null)) as {
    data?: { previousAt?: unknown }
  } | null
  const previousAt = body?.data?.previousAt
  return typeof previousAt === 'string' ? previousAt : null
}

/**
 * `PUT /api/user/continue`: undoes a removal.
 *
 * @throws When the account did not accept it
 */
export const restoreInAccount = async (
  fetchImpl: ContinueFetch,
  kind: 'anime' | 'manga',
  id: number,
  at: string | undefined
): Promise<void> => {
  const date = at ? `&at=${encodeURIComponent(at)}` : ''
  await send(fetchImpl, 'PUT', `kind=${kind}&id=${id}${date}`)
}
