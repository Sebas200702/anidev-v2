/**
 * Pure logic behind the {@link AddToList} control.
 *
 * @module domains/user/components/add-to-list/helpers
 * @remarks
 * Kept free of DOM access so the request shape and the envelope parsing are
 * unit-tested; `script.ts` only wires these to the markup.
 */
import { readSetting } from '@settings/utils/settings-store'
import type { UserListStatus } from '@user/schemas/user-list-schema'
import {
  DEFAULT_LIST_STATUS,
  DEFAULT_STATUS_SETTING,
  HTTP_UNAUTHORIZED,
  LIST_MESSAGES,
  LIST_STATUS_OPTIONS,
  SUBMIT_LABELS,
} from './constants'
import type {
  ListAction,
  ListEntry,
  ListFetcher,
  ListRequest,
  ListResult,
} from './types'
import { buildListRequest } from './requests'

/**
 * Copy for the primary button.
 *
 * @param hasEntry - Whether the anime is already in one of the viewer's lists
 */
export const getSubmitLabel = (hasEntry: boolean): string =>
  hasEntry ? SUBMIT_LABELS.update : SUBMIT_LABELS.add

/**
 * Narrows a raw `<select>` value to a list status.
 *
 * @remarks
 * The DOM can be edited by the viewer; an unknown value falls back to the
 * default instead of reaching the API as a 400.
 */
export const toListStatus = (value: string): UserListStatus =>
  LIST_STATUS_OPTIONS.find((option) => option.value === value)?.value ??
  DEFAULT_LIST_STATUS

/**
 * The status the viewer chose for new titles ("New titles go to"), if any.
 *
 * @param read - Reads a stored setting; injected so tests need no browser
 */
export const readChosenListStatus = (
  read: (path: string) => unknown = readSetting
): UserListStatus | undefined =>
  LIST_STATUS_OPTIONS.find(
    ({ value }) => value === read(DEFAULT_STATUS_SETTING)
  )?.value

/** Whether "New titles go to" is "Ask me": the viewer picks the status each time. */
export const isAskingListStatus = (
  read: (path: string) => unknown = readSetting
): boolean => read(DEFAULT_STATUS_SETTING) === 'ask'

/** Same as {@link readChosenListStatus}, with the default when none. */
export const readDefaultListStatus = (
  read: (path: string) => unknown = readSetting
): UserListStatus => readChosenListStatus(read) ?? DEFAULT_LIST_STATUS

export { buildListRequest, buildRestoreRequest } from './requests'

const readRemoved = (body: unknown): ListEntry | undefined => {
  const entry = (body as { data?: { entry?: ListEntry | null } })?.data?.entry
  return entry ?? undefined
}

const readEnvelopeError = (body: unknown): string | undefined => {
  if (typeof body !== 'object' || body == null) return
  const { error } = body as { error?: unknown }
  return typeof error === 'string' && error.length > 0 ? error : undefined
}

/**
 * Reduces the API envelope `{ data, status, error?, code? }` to what the UI
 * announces.
 *
 * @param action - The mutation that was sent
 * @param httpStatus - `Response.status`
 * @param body - Parsed JSON body (anything; malformed bodies are tolerated)
 */
export const parseListResponse = (
  action: ListAction,
  httpStatus: number,
  body: unknown
): ListResult => {
  const error = readEnvelopeError(body)
  const isSuccess = httpStatus >= 200 && httpStatus < 300 && !error
  if (isSuccess) {
    const message =
      action === 'save' ? LIST_MESSAGES.saved : LIST_MESSAGES.removed
    const entry = action === 'remove' ? readRemoved(body) : undefined
    return { ok: true, message, ...(entry && { entry }) }
  }
  if (httpStatus === HTTP_UNAUTHORIZED) {
    return { ok: false, message: LIST_MESSAGES.sessionExpired }
  }
  return { ok: false, message: error ?? LIST_MESSAGES.failed }
}

/** Sends a built request and never throws. */
export const sendListRequest = async (
  fetcher: ListFetcher,
  action: ListAction,
  { url, init }: ListRequest
): Promise<ListResult> => {
  try {
    const response = await fetcher(url, init)
    const body: unknown = await response.json().catch(() => undefined)
    return parseListResponse(action, response.status, body)
  } catch {
    return { ok: false, message: LIST_MESSAGES.failed }
  }
}

/**
 * Sends a list mutation and never throws.
 *
 * @param fetcher - `fetch`, injected so tests need no network
 */
export const submitListChange = (
  fetcher: ListFetcher,
  action: ListAction,
  malId: number,
  status: UserListStatus
): Promise<ListResult> =>
  sendListRequest(fetcher, action, buildListRequest(action, malId, status))
