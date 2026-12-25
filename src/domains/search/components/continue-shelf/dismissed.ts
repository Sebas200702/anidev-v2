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
import { DISMISSED_STORAGE_KEY } from './constants'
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

/** When this device removed the title, if it did. */
export const readRemoval = (key: string): number | undefined =>
  readStored()[key]

/** Writes this device's removal of a title; `undefined` forgets it. */
export const writeRemoval = (key: string, at: number | undefined): void => {
  try {
    const { [key]: _old, ...rest } = readStored()
    localStorage.setItem(
      storageKey(),
      JSON.stringify(at === undefined ? rest : { ...rest, [key]: at })
    )
  } catch {
    // Without storage the removal lasts as long as the page.
  }
}
