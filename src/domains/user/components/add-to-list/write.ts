/**
 * Sends one change of a list entry, with a session ready for it.
 *
 * @module domains/user/components/add-to-list/write
 */
import { ensureSession, withSessionRecovery } from '@utils/ensure-session'
import { LIST_MESSAGES } from './constants'
import { sendListRequest } from './helpers'
import { invalidateUserListsCache } from './hydrate'
import type { ListAction, ListFetcher, ListRequest, ListResult } from './types'

const browserFetch: ListFetcher = (url, init) =>
  withSessionRecovery(() => fetch(url, init))

export const writeList = async (
  action: ListAction,
  request: ListRequest
): Promise<ListResult> => {
  // A visitor's first save creates their guest session.
  const result = (await ensureSession())
    ? await sendListRequest(browserFetch, action, request)
    : { ok: false, message: LIST_MESSAGES.failed }
  if (result.ok) invalidateUserListsCache()
  return result
}
