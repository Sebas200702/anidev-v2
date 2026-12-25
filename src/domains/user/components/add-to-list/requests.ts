/**
 * The requests of a list entry.
 *
 * @module domains/user/components/add-to-list/requests
 */
import type { UserListStatus } from '@user/schemas/user-list-schema'
import { LIST_ENDPOINT } from './constants'
import type { ListAction, ListEntry, ListRequest } from './types'

/**
 * Builds the `fetch` call for a list mutation.
 *
 * @remarks
 * `save` upserts (`PUT`) the status; `remove` (`DELETE`) sends only the id,
 * matching `userListDeleteRequestSchema`.
 *
 * @example
 * ```ts
 * const { url, init } = buildListRequest('save', 1, 'watching')
 * await fetch(url, init)
 * ```
 */
export const buildListRequest = (
  action: ListAction,
  malId: number,
  status: UserListStatus
): ListRequest => {
  const isSave = action === 'save'
  return toRequest(
    isSave ? 'PUT' : 'DELETE',
    isSave ? { animeId: malId, status } : { animeId: malId }
  )
}

const toRequest = (method: 'PUT' | 'DELETE', body: object): ListRequest => ({
  url: LIST_ENDPOINT,
  init: {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  },
})

/** `PUT` of everything a removal erased. */
export const buildRestoreRequest = (entry: ListEntry): ListRequest =>
  toRequest('PUT', entry)
