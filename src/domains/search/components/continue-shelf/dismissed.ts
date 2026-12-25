/**
 * Titles removed from the continue section.
 *
 * @module domains/search/components/continue-shelf/dismissed
 * @remarks
 * The device keeps its own record (guests, sync off, offline) and a synced
 * account keeps one too. Progress is never deleted: an entry newer than the
 * removal shows again.
 */
import { currentUserId, scopedStorageKey } from '@player/utils/storage-scope'
import type { ContinueFetch } from './account'
import { CONTINUE_ENDPOINT, DISMISSED_STORAGE_KEY } from './constants'
import type { ContinueDismissal } from './types'

/** Removal time (epoch ms) per title key. */
export type DismissedMap = Map<string, number>

export const titleKey = (kind: 'anime' | 'manga', id: number): string =>
  `${kind}:${id}`

const storageKey = (): string =>
  scopedStorageKey(DISMISSED_STORAGE_KEY, currentUserId())

const readStored = (): Record<string, number> => {
  try {
    const value: unknown = JSON.parse(
      localStorage.getItem(storageKey()) ?? '{}'
    )
    return typeof value === 'object' && value !== null
      ? (value as Record<string, number>)
      : {}
  } catch {
    return {}
  }
}

/** Removals of this device and of the account, the newest per title. */
export const readDismissed = (
  account: readonly ContinueDismissal[] = []
): DismissedMap => {
  const map: DismissedMap = new Map(Object.entries(readStored()))
  for (const { kind, id, at } of account) {
    const key = titleKey(kind, id)
    const time = Date.parse(at)
    if (time > (map.get(key) ?? 0)) map.set(key, time)
  }
  return map
}

/** `true` while the entry is not newer than the title's removal. */
export const isDismissed = (
  dismissed: DismissedMap,
  kind: 'anime' | 'manga',
  id: number,
  updatedAt: number
): boolean => updatedAt <= (dismissed.get(titleKey(kind, id)) ?? -1)

/** Removes a title on this device and, when asked, in the account. */
export const dismissTitle = async (
  kind: 'anime' | 'manga',
  id: number,
  { sync, fetchImpl }: { sync: boolean; fetchImpl: ContinueFetch }
): Promise<void> => {
  try {
    localStorage.setItem(
      storageKey(),
      JSON.stringify({ ...readStored(), [titleKey(kind, id)]: Date.now() })
    )
  } catch {
    // Without storage the removal lasts as long as the page.
  }
  if (!sync) return
  await fetchImpl(`${CONTINUE_ENDPOINT}?kind=${kind}&id=${id}`, {
    method: 'DELETE',
    credentials: 'same-origin',
  }).catch(() => {})
}
