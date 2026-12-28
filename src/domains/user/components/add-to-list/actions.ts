/**
 * The changes a viewer makes to a list entry, each with its way back.
 *
 * @module domains/user/components/add-to-list/actions
 * @remarks
 * The forms change at once and go back when the server refuses; success is
 * said only after it accepted.
 */
import { clientText } from '@shared/i18n/translate/client'
import { toast } from '@components/toaster'
import type { UserListStatus } from '@user/schemas/user-list-schema'
import { LIST_STATUS_OPTIONS } from './constants'
import { buildListRequest, buildRestoreRequest } from './helpers'
import { publishListPending, publishListStatus } from './list-events'
import type { ListEntry, ListRequest } from './types'
import { writeList } from './write'

interface Change {
  malId: number
  status: UserListStatus | undefined
  before: UserListStatus | undefined
}

const toastId = (malId: number) => `list:${malId}`

const fail = (malId: number, title: string, retry?: () => unknown) =>
  toast({
    id: toastId(malId),
    kind: 'error',
    title: clientText(title),
    ...(retry && { action: { label: clientText('Retry'), run: retry } }),
  })

/** How many changes each title had: a toast of an older one is spent. */
const changes = new Map<number, number>()

/** Runs `run` only while no other change of the title came after. */
const whileCurrent = (malId: number, run: () => unknown) => {
  const at = changes.get(malId)
  return () => {
    if (changes.get(malId) === at) return run()
  }
}

/** Shows `change.status`, sends it and goes back when it is refused. */
const apply = async (change: Change, request: ListRequest) => {
  const { malId, status, before } = change
  const at = (changes.get(malId) ?? 0) + 1
  changes.set(malId, at)
  publishListStatus(malId, status)
  const action = status === undefined ? 'remove' : 'save'
  const result = await writeList(action, request)
  if (!result.ok && changes.get(malId) === at) {
    publishListStatus(malId, before)
  }
  return result
}

const undo = async (change: Change, request: ListRequest): Promise<void> => {
  publishListPending(change.malId, true)
  try {
    const result = await apply(change, request)
    if (result.ok) return
    const retry = whileCurrent(change.malId, () => undo(change, request))
    fail(change.malId, result.message, retry)
  } finally {
    publishListPending(change.malId, false)
  }
}

export const saveStatus = async (
  malId: number,
  status: UserListStatus,
  before: UserListStatus | undefined
) => {
  const request = buildListRequest('save', malId, status)
  const result = await apply({ malId, status, before }, request)
  if (!result.ok) return fail(malId, result.message)
  const label = LIST_STATUS_OPTIONS.find(({ value }) => value === status)?.label
  const back = { malId, status: before, before: status }
  const backRequest = buildListRequest(
    before === undefined ? 'remove' : 'save',
    malId,
    before ?? status
  )
  toast({
    id: toastId(malId),
    kind: 'success',
    title:
      before === status
        ? clientText('Saved to your list')
        : clientText('Moved to {status}', {
            status: clientText(label ?? status),
          }),
    ...(before !== status && {
      action: {
        label: clientText('Undo'),
        run: whileCurrent(malId, () => undo(back, backRequest)),
      },
    }),
  })
}

export const removeEntry = async (
  malId: number,
  before: UserListStatus | undefined
) => {
  const request = buildListRequest('remove', malId, before ?? 'plan_to_watch')
  const change = { malId, status: undefined, before }
  const result = await apply(change, request)
  if (!result.ok) return fail(malId, result.message)
  const entry: ListEntry | undefined = result.entry
  const restore = entry && {
    change: { malId, status: entry.status, before: undefined },
    request: buildRestoreRequest(entry),
  }
  toast({
    id: toastId(malId),
    kind: 'removed',
    title: clientText('Removed from your list'),
    ...(restore && {
      action: {
        label: clientText('Undo'),
        run: whileCurrent(malId, () => undo(restore.change, restore.request)),
      },
    }),
  })
}
