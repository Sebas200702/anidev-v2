/**
 * Constants for the {@link AddToList} control.
 *
 * @module domains/user/components/add-to-list/constants
 */
import type { UserListStatus } from '@user/schemas/user-list-schema'
import type { ListStatusOption } from './types'

/** The user list API the control writes to. */
export const LIST_ENDPOINT = '/api/user/lists'

/** Status the API answers when the session is missing or expired. */
export const HTTP_UNAUTHORIZED = 401

/** Status preselected when the anime is not in a list yet. */
export const DEFAULT_LIST_STATUS: UserListStatus = 'plan_to_watch'

/** Stored choice of "New titles go to". */
export const DEFAULT_STATUS_SETTING = 'site.lists.defaultStatus'

/** Every list status with its human label, in list order. */
export const LIST_STATUS_OPTIONS: readonly ListStatusOption[] = [
  { value: 'watching', label: 'Watching' },
  { value: 'completed', label: 'Completed' },
  { value: 'plan_to_watch', label: 'Plan to watch' },
  { value: 'on_hold', label: 'On hold' },
  { value: 'dropped', label: 'Dropped' },
]

/** Submit button copy, keyed by whether an entry exists. */
export const SUBMIT_LABELS = {
  add: 'Add to list',
  update: 'Update list',
} as const

/** Outcome copy announced in the live region. */
export const LIST_MESSAGES = {
  saved: 'Saved to your list.',
  removed: 'Removed from your list.',
  pending: 'Saving…',
  sessionExpired: 'Your session expired. Sign in again.',
  failed: 'Could not update your list. Try again.',
} as const
