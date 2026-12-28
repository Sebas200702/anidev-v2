/**
 * Saves the picked week to the viewer's list, with the add-to-list requests.
 *
 * @module domains/anime/components/calendar-cta/save
 * @remarks A visitor's first save creates their guest session. A title already
 * in a list keeps its status.
 */
import {
  fetchUserLists,
  type UserListSummaryItem,
} from '@user/components/add-to-list/hydrate'
import { publishListStatus } from '@user/components/add-to-list/list-events'
import { buildListRequest } from '@user/components/add-to-list/requests'
import { writeList } from '@user/components/add-to-list/write'
import { ensureSession } from '@utils/ensure-session'

export interface SaveWeekDeps {
  ensureSession: () => Promise<unknown>
  fetchUserLists: () => Promise<UserListSummaryItem[] | null>
  writeList: typeof writeList
  publishListStatus: typeof publishListStatus
}

const browserDeps: SaveWeekDeps = {
  ensureSession,
  fetchUserLists: () => fetchUserLists(),
  writeList,
  publishListStatus,
}

/** @returns Ids added, how many were already listed and how many failed */
export const saveWeek = async (
  ids: readonly number[],
  deps: SaveWeekDeps = browserDeps
) => {
  const lists = (await deps.ensureSession())
    ? await deps.fetchUserLists()
    : null
  const result = { added: [] as number[], kept: 0, failed: 0 }
  if (!lists) return { ...result, failed: ids.length }

  for (const malId of ids) {
    if (lists.some(({ animeId }) => animeId === malId)) {
      result.kept++
      continue
    }
    const request = buildListRequest('save', malId, 'plan_to_watch')
    if ((await deps.writeList('save', request)).ok) {
      result.added.push(malId)
      deps.publishListStatus(malId, 'plan_to_watch')
    } else result.failed++
  }
  return result
}

/** Takes back what {@link saveWeek} added. */
export const removeWeek = async (ids: readonly number[]) => {
  let failed = 0
  for (const malId of ids) {
    const request = buildListRequest('remove', malId, 'plan_to_watch')
    if ((await writeList('remove', request)).ok) {
      publishListStatus(malId, undefined)
    } else failed++
  }
  return failed
}
